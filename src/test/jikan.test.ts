import { describe, expect, it } from "vitest";

import {
  JikanError,
  RANKING_FILTERS,
  SEARCH_DEBOUNCE_MS,
  canSearch,
  createJikanClient,
  retryDelay,
  searchPath,
  toAnime,
  toAnimeList,
  type JikanAnime,
} from "@/lib/jikan";

const raw = (id: number, extra: Partial<JikanAnime> = {}): JikanAnime => ({
  mal_id: id,
  title: `Anime ${id}`,
  images: {
    jpg: { image_url: `https://cdn/${id}.jpg`, large_image_url: `https://cdn/${id}l.jpg` },
  },
  genres: [{ name: "Action" }],
  year: 2020,
  ...extra,
});

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers });

function fakeClient(responses: Array<() => Response | Promise<Response>>) {
  const calls: string[] = [];
  const sleeps: number[] = [];
  let clock = 0;
  const client = createJikanClient({
    fetch: async (url) => {
      calls.push(String(url));
      const next = responses.shift();
      if (!next) throw new Error("no more responses");
      return next();
    },
    now: () => clock,
    sleep: async (ms) => {
      sleeps.push(ms);
      clock += ms;
    },
  });
  return { client, calls, sleeps };
}

describe("MyAnimeList mapping", () => {
  it("uses the HD cover, English title and a Portuguese genre", () => {
    const a = toAnime(
      raw(16498, { title: "Shingeki no Kyojin", title_english: "Attack on Titan" }),
    );
    expect(a).toEqual({
      id: "mal-16498",
      title: "Attack on Titan",
      image: "https://cdn/16498l.jpg",
      genre: "Ação",
      year: 2020,
    });
  });

  it("skips 'Award Winning' and falls back to the airing year", () => {
    const a = toAnime(
      raw(1, {
        year: null,
        genres: [{ name: "Award Winning" }, { name: "Drama" }],
        aired: { prop: { from: { year: 1998 } } },
      }),
    );
    expect(a.genre).toBe("Drama");
    expect(a.year).toBe(1998);
  });

  it("drops repeated anime across pages", () => {
    const list = toAnimeList([{ data: [raw(1), raw(2)] }, { data: [raw(2), raw(3)] }]);
    expect(list.map((a) => a.id)).toEqual(["mal-1", "mal-2", "mal-3"]);
  });
});

describe("Ranking filters", () => {
  it("offers the four requested filters with the right endpoints", () => {
    expect(RANKING_FILTERS.top.label).toBe("Mais Populares da História");
    expect(RANKING_FILTERS.top.paths[0]).toMatch(/^\/top\/anime/);
    expect(RANKING_FILTERS.season.label).toBe("Em Exibição / Temporada Atual");
    expect(RANKING_FILTERS.season.paths[0]).toMatch(/^\/seasons\/now/);
    expect(RANKING_FILTERS.action.label).toBe("Animes de Ação/Shounen");
    expect(RANKING_FILTERS.action.paths[0]).toContain("genres=1,27");
    expect(RANKING_FILTERS.retro.label).toBe("Animes Retrô (Anos 90/2000)");
    expect(RANKING_FILTERS.retro.paths[0]).toContain("start_date=1990-01-01");
    expect(RANKING_FILTERS.retro.paths[0]).toContain("end_date=2009-12-31");
  });
});

describe("Search", () => {
  it("waits ~400ms after typing stops", () => {
    expect(SEARCH_DEBOUNCE_MS).toBe(400);
  });

  it("calls GET /anime?q= with the typed text", () => {
    expect(searchPath(" one piece ")).toMatch(/^\/anime\?q=one%20piece/);
  });

  it("needs at least 3 letters", () => {
    expect(canSearch("na")).toBe(false);
    expect(canSearch("nar")).toBe(true);
  });
});

describe("Rate limit handling", () => {
  it("backs off 1s, 2s, 4s and honors Retry-After", () => {
    expect([0, 1, 2].map((n) => retryDelay(n))).toEqual([1000, 2000, 4000]);
    expect(retryDelay(0, "3")).toBe(3000);
    expect(retryDelay(10)).toBe(8000);
  });

  it("retries after a 429 and then succeeds", async () => {
    const { client, calls } = fakeClient([() => json({}, 429), () => json({ data: [raw(1)] })]);
    const list = await client.search("naruto");
    expect(calls).toHaveLength(2);
    expect(list[0]?.id).toBe("mal-1");
  });

  it("gives up with a rate-limit error after repeated 429s", async () => {
    const { client } = fakeClient(Array.from({ length: 5 }, () => () => json({}, 429)));
    await expect(client.search("naruto")).rejects.toMatchObject({ kind: "rate" });
  });

  it("does not retry a bad request", async () => {
    const { client, calls } = fakeClient([() => json({}, 400)]);
    await expect(client.search("x")).rejects.toBeInstanceOf(JikanError);
    expect(calls).toHaveLength(1);
  });

  it("spaces back-to-back requests at least 400ms apart", async () => {
    const { client, sleeps } = fakeClient([
      () => json({ data: [raw(1)] }),
      () => json({ data: [raw(2)] }),
    ]);
    await client.rankingPool("top");
    expect(sleeps).toEqual([400]);
  });
});
