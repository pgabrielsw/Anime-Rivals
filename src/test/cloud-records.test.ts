import { describe, expect, it } from "vitest";

import { LEGACY_ANIMES, type Anime } from "@/data/animes";
import { createEmptySlots, placeAnime } from "@/lib/blind-ranking";
import {
  buildRankingData,
  parseRankingData,
  readPendingRanking,
  rowToTake,
  takeToRow,
  takesToImport,
  PENDING_RANKING_KEY,
} from "@/lib/cloud-records";
import type { HotTake } from "@/lib/hot-takes";

const anime: Anime = {
  id: "mal-1",
  title: "Cowboy Bebop",
  image: "https://cdn/1.jpg",
  genre: "Ação",
  year: 1998,
};
const take: HotTake = {
  animeId: anime.id,
  anime,
  rating: 9,
  tag: "Obra-Prima",
  comment: " Jazz ",
  updatedAt: 1,
};

function fullSlots() {
  let slots = createEmptySlots();
  LEGACY_ANIMES.slice(0, 10).forEach((a, i) => (slots = placeAnime(slots, i, a)));
  return slots;
}

describe("Hot takes in the cloud", () => {
  it("stores anime id, title, cover, rating (1-10), tag and comment", () => {
    expect(takeToRow(take)).toEqual({
      anime_id: "mal-1",
      anime_title: "Cowboy Bebop",
      anime_image: "https://cdn/1.jpg",
      anime_genre: "Ação",
      anime_year: 1998,
      rating: 9,
      tag: "Obra-Prima",
      comment: "Jazz",
    });
  });

  it("reads a row back into the same opinion", () => {
    const back = rowToTake({ ...takeToRow(take), updated_at: "2026-10-30T00:00:00Z" });
    expect(back?.anime.title).toBe("Cowboy Bebop");
    expect(back?.rating).toBe(9);
  });

  it("ignores rows with a rating outside 1-10 or an unknown tag", () => {
    expect(rowToTake({ ...takeToRow(take), rating: 11 })).toBeNull();
    expect(rowToTake({ ...takeToRow(take), tag: "Mid" })).toBeNull();
  });

  it("after sign-in, only browser opinions missing from the account are uploaded", () => {
    const other = { ...take, animeId: "mal-2", anime: { ...anime, id: "mal-2" } };
    const ids = takesToImport({ "mal-1": take, "mal-2": other }, { "mal-1": take }).map(
      (t) => t.animeId,
    );
    expect(ids).toEqual(["mal-2"]);
  });
});

describe("Blind ranking history", () => {
  it("saves all 10 anime with their positions 1 to 10", () => {
    const data = buildRankingData(fullSlots(), "surpresa", "top");
    expect(data?.slots).toHaveLength(10);
    expect(data?.slots[0]).toEqual({ position: 1, anime: LEGACY_ANIMES[0] });
    expect(data?.slots[9]?.position).toBe(10);
  });

  it("does not save an unfinished round", () => {
    expect(buildRankingData(placeAnime(createEmptySlots(), 0, anime), "manual", null)).toBeNull();
  });

  it("reads a saved round back in order", () => {
    const data = buildRankingData(fullSlots(), "surpresa", "retro")!;
    const shuffled = { ...data, slots: [...data.slots].reverse() };
    const parsed = parseRankingData(shuffled);
    expect(parsed?.filter).toBe("retro");
    expect(parsed?.mode).toBe("surpresa");
    expect(parsed?.slots.map((a) => a.id)).toEqual(LEGACY_ANIMES.slice(0, 10).map((a) => a.id));
  });

  it("saves a hand-picked Top 10 as 'manual' with no filter", () => {
    const data = buildRankingData(fullSlots(), "manual", "top")!;
    expect(data.mode).toBe("manual");
    expect(data.filter).toBeNull();
    expect(parseRankingData(data)?.mode).toBe("manual");
  });

  it("reads rankings saved before modes existed as 'surpresa'", () => {
    const { mode: _drop, ...legacy } = buildRankingData(fullSlots(), "surpresa", "top")!;
    expect(parseRankingData(legacy)?.mode).toBe("surpresa");
  });

  it("keeps a visitor's finished round until sign-in", () => {
    const data = buildRankingData(fullSlots(), "surpresa", "top");
    const storage = {
      getItem: (k: string) => (k === PENDING_RANKING_KEY ? JSON.stringify(data) : null),
    };
    expect(readPendingRanking(storage)?.slots).toHaveLength(10);
    expect(readPendingRanking({ getItem: () => "{bad" })).toBeNull();
  });
});
