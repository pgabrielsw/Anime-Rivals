import type { Anime } from "@/data/animes";

export const SLOT_COUNT = 10;

export type Slots = (Anime | null)[];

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

export function filledCount(slots: Slots): number {
  return slots.filter(Boolean).length;
}

export function isRoundComplete(slots: Slots): boolean {
  return filledCount(slots) === SLOT_COUNT;
}
