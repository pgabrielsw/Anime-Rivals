import { describe, expect, it } from "vitest";

import { LEGACY_ANIMES as ANIMES, type Anime } from "@/data/animes";
import {
  SLOT_COUNT,
  canStartRound,
  createEmptySlots,
  createRoundQueue,
  isRoundComplete,
  placeAnime,
  addAnime,
  hasAnime,
  moveSlot,
  nextEmptySlot,
  removeAt,
} from "@/lib/blind-ranking";
import {
  OPINION_TAGS,
  isValidRating,
  loadHotTakes,
  sortAndFilterTakes,
  type HotTake,
} from "@/lib/hot-takes";
import { parseMuted } from "@/lib/sfx";
import { formatRankingText } from "@/lib/share";

const [first0, second0] = ANIMES as [Anime, Anime];

describe("Blind ranking", () => {
  it("has 10 empty slots at the start", () => {
    const slots = createEmptySlots();
    expect(slots).toHaveLength(10);
    expect(slots.every((s) => s === null)).toBe(true);
  });

  it("a round can start only with at least 10 different anime", () => {
    expect(canStartRound(ANIMES.slice(0, 10))).toBe(true);
    expect(canStartRound(ANIMES.slice(0, 9))).toBe(false);
    expect(canStartRound([...ANIMES.slice(0, 9), ANIMES[0]!])).toBe(false);
  });

  it("deals 10 different anime per round", () => {
    const queue = createRoundQueue(ANIMES);
    expect(queue).toHaveLength(SLOT_COUNT);
    expect(new Set(queue.map((a) => a.id)).size).toBe(SLOT_COUNT);
  });

  it("an occupied slot cannot be changed", () => {
    const first = placeAnime(createEmptySlots(), 0, first0);
    const second = placeAnime(first, 0, second0);
    expect(second[0]?.id).toBe(first0.id);
  });

  it("the round completes only when all 10 slots are filled", () => {
    let slots = createEmptySlots();
    const queue = createRoundQueue(ANIMES);
    queue.slice(0, 9).forEach((a, i) => (slots = placeAnime(slots, i, a)));
    expect(isRoundComplete(slots)).toBe(false);
    slots = placeAnime(slots, 9, queue[9]!);
    expect(isRoundComplete(slots)).toBe(true);
  });
});

describe("Hot takes", () => {
  it("ratings go from 1 to 10", () => {
    expect(isValidRating(1)).toBe(true);
    expect(isValidRating(10)).toBe(true);
    expect(isValidRating(0)).toBe(false);
    expect(isValidRating(11)).toBe(false);
  });

  it("offers exactly the five opinion tags", () => {
    expect([...OPINION_TAGS]).toEqual([
      "Aclamação Imparável",
      "Superestimado",
      "Subestimado",
      "Obra-Prima",
      "Decepcionante",
    ]);
  });

  it("ignores saved takes with an invalid rating", () => {
    const raw = JSON.stringify({
      aot: { animeId: "aot", rating: 15, tag: "Obra-Prima", comment: "", updatedAt: 1 },
      jjk: { animeId: "jjk", rating: 8, tag: "Superestimado", comment: "ok", updatedAt: 2 },
    });
    const takes = loadHotTakes({ getItem: () => raw });
    expect(Object.keys(takes)).toEqual(["jjk"]);
  });

  it("keeps the anime saved with a MyAnimeList take", () => {
    const anime = {
      id: "mal-52991",
      title: "Frieren",
      image: "https://cdn.myanimelist.net/x.jpg",
      genre: "Aventura",
      year: 2023,
    };
    const raw = JSON.stringify({
      "mal-52991": {
        animeId: "mal-52991",
        anime,
        rating: 10,
        tag: "Obra-Prima",
        comment: "",
        updatedAt: 5,
      },
    });
    expect(loadHotTakes({ getItem: () => raw })["mal-52991"]?.anime.title).toBe("Frieren");
  });

  it("restores the cover of takes saved before the search existed", () => {
    const raw = JSON.stringify({
      aot: { animeId: "aot", rating: 9, tag: "Obra-Prima", comment: "", updatedAt: 1 },
    });
    expect(loadHotTakes({ getItem: () => raw })["aot"]?.anime.title).toBe("Attack on Titan");
  });
});

describe("Hot takes panel filters", () => {
  const anime = ANIMES[0]!;
  const takes: HotTake[] = [
    { animeId: "aot", anime, rating: 6, tag: "Superestimado", comment: "", updatedAt: 3 },
    { animeId: "jjk", anime, rating: 9, tag: "Obra-Prima", comment: "", updatedAt: 1 },
    { animeId: "opm", anime, rating: 2, tag: "Superestimado", comment: "", updatedAt: 2 },
  ];

  it("'Maior Nota' puts the highest rating first", () => {
    expect(sortAndFilterTakes([...takes], "highest").map((t) => t.rating)).toEqual([9, 6, 2]);
  });

  it("'Menor Nota' puts the lowest rating first", () => {
    expect(sortAndFilterTakes([...takes], "lowest").map((t) => t.rating)).toEqual([2, 6, 9]);
  });

  it("filtering by 'Superestimado' shows only those takes", () => {
    const ids = sortAndFilterTakes([...takes], "recent", "Superestimado").map((t) => t.animeId);
    expect(ids).toEqual(["aot", "opm"]);
  });
});

describe("Sharing", () => {
  it("ranking text lists all 10 positions with the champion first and the signature", () => {
    let slots = createEmptySlots();
    ANIMES.slice(0, 10).forEach((a, i) => (slots = placeAnime(slots, i, a)));
    const text = formatRankingText(slots, "Pablo");
    expect(text).toContain(`1º ${ANIMES[0]!.title}`);
    expect(text).toContain(`10º ${ANIMES[9]!.title}`);
    expect(text).toContain("— Pablo");
  });

  it("sound starts on unless the user muted it", () => {
    expect(parseMuted(null)).toBe(false);
    expect(parseMuted("1")).toBe(true);
    expect(parseMuted("0")).toBe(false);
  });
});

describe("Top 10 'Do meu jeito'", () => {
  const [a, b, c] = ANIMES as [Anime, Anime, Anime];

  it("adds to the first empty position by default", () => {
    let slots = addAnime(createEmptySlots(), a);
    slots = addAnime(slots, b);
    expect(slots[0]?.id).toBe(a.id);
    expect(slots[1]?.id).toBe(b.id);
    expect(nextEmptySlot(slots)).toBe(2);
  });

  it("adds to the chosen empty position when there is one", () => {
    const slots = addAnime(createEmptySlots(), a, 4);
    expect(slots[4]?.id).toBe(a.id);
    expect(nextEmptySlot(slots)).toBe(0);
  });

  it("never repeats an anime and ignores adds when full", () => {
    const once = addAnime(createEmptySlots(), a);
    expect(addAnime(once, a)).toBe(once);
    let full = createEmptySlots();
    ANIMES.slice(0, 10).forEach((x) => (full = addAnime(full, x)));
    expect(isRoundComplete(full)).toBe(true);
    expect(nextEmptySlot(full)).toBeNull();
    expect(addAnime(full, ANIMES[10]!)).toBe(full);
  });

  it("removes and reorders freely", () => {
    let slots = addAnime(addAnime(addAnime(createEmptySlots(), a), b), c);
    slots = moveSlot(slots, 2, 0);
    expect(slots.slice(0, 3).map((x) => x?.id)).toEqual([c.id, b.id, a.id]);
    slots = removeAt(slots, 1);
    expect(slots[1]).toBeNull();
    expect(hasAnime(slots, b.id)).toBe(false);
    expect(moveSlot(slots, 0, 1)[1]?.id).toBe(c.id);
  });
});
