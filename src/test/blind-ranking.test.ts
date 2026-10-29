import { describe, expect, it } from "vitest";

import { ANIMES, type Anime } from "@/data/animes";
import {
  SLOT_COUNT,
  createEmptySlots,
  createRoundQueue,
  isRoundComplete,
  placeAnime,
} from "@/lib/blind-ranking";
import { OPINION_TAGS, isValidRating, loadHotTakes } from "@/lib/hot-takes";

const [first0, second0] = ANIMES as [Anime, Anime];

describe("Blind ranking", () => {
  it("has 10 empty slots at the start", () => {
    const slots = createEmptySlots();
    expect(slots).toHaveLength(10);
    expect(slots.every((s) => s === null)).toBe(true);
  });

  it("mock list has at least 15 anime with title, cover and genre", () => {
    expect(ANIMES.length).toBeGreaterThanOrEqual(15);
    for (const a of ANIMES) {
      expect(a.title && a.image && a.genre).toBeTruthy();
    }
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
});
