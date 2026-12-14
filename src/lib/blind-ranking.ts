import type { Anime } from "@/data/animes";

export const SLOT_COUNT = 10;

export type Slots = (Anime | null)[];

/**
 * How a Top 10 was built: "manual" (default) — the player searches and picks
 * each anime and can reorder freely; "surpresa" — 10 random anime shown one at
 * a time, each locked where it is placed.
 */
export type RankingMode = "manual" | "surpresa";
export const RANKING_MODES: readonly RankingMode[] = ["manual", "surpresa"];

export function isRankingMode(value: unknown): value is RankingMode {
  return value === "manual" || value === "surpresa";
}

export function createEmptySlots(): Slots {
  return Array.from({ length: SLOT_COUNT }, () => null);
}

/** A round needs at least one different anime per slot. */
export function canStartRound(pool: Anime[]): boolean {
  return new Set(pool.map((a) => a.id)).size >= SLOT_COUNT;
}

/** Shuffle the pool and pick one anime per slot for the round (no repeats). */
export function createRoundQueue(pool: Anime[], random: () => number = Math.random): Anime[] {
  const copy = [...pool];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    const tmp = copy[i]!;
    copy[i] = copy[j]!;
    copy[j] = tmp;
  }
  return copy.slice(0, SLOT_COUNT);
}

/**
 * Put an anime in a slot. Occupied slots are locked for the rest of the round,
 * so placing into one returns the slots unchanged.
 */
export function placeAnime(slots: Slots, index: number, anime: Anime): Slots {
  if (index < 0 || index >= SLOT_COUNT) return slots;
  if (slots[index] !== null) return slots;
  const next = [...slots];
  next[index] = anime;
  return next;
}

/* ---------- "Do meu jeito" (manual) ---------- */

export function hasAnime(slots: Slots, animeId: string): boolean {
  return slots.some((a) => a?.id === animeId);
}

/**
 * Add an anime to the preferred empty slot, or else the first empty one.
 * Unchanged when it is already in the Top 10 or there is no room.
 */
export function addAnime(slots: Slots, anime: Anime, preferred?: number | null): Slots {
  if (hasAnime(slots, anime.id)) return slots;
  const target =
    preferred !== undefined && preferred !== null && slots[preferred] === null
      ? preferred
      : slots.indexOf(null);
  if (target < 0 || target >= SLOT_COUNT) return slots;
  const next = [...slots];
  next[target] = anime;
  return next;
}

export function removeAt(slots: Slots, index: number): Slots {
  if (index < 0 || index >= SLOT_COUNT || slots[index] === null) return slots;
  const next = [...slots];
  next[index] = null;
  return next;
}

/** Swap two positions (either may be empty). */
export function moveSlot(slots: Slots, from: number, to: number): Slots {
  if (from === to || from < 0 || to < 0 || from >= SLOT_COUNT || to >= SLOT_COUNT) return slots;
  const next = [...slots];
  [next[from], next[to]] = [next[to] ?? null, next[from] ?? null];
  return next;
}

/** First empty position, or null when the Top 10 is full. */
export function nextEmptySlot(slots: Slots): number | null {
  const i = slots.indexOf(null);
  return i < 0 ? null : i;
}

export function filledCount(slots: Slots): number {
  return slots.filter(Boolean).length;
}

export function isRoundComplete(slots: Slots): boolean {
  return filledCount(slots) === SLOT_COUNT;
}
