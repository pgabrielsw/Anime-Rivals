export const OPINION_TAGS = [
  "Aclamação Imparável",
  "Superestimado",
  "Subestimado",
  "Obra-Prima",
  "Decepcionante",
] as const;

export type OpinionTag = (typeof OPINION_TAGS)[number];

export const TAG_STYLES: Record<OpinionTag, string> = {
  "Aclamação Imparável": "tag-glow border-tag-acclaim/70 bg-tag-acclaim/15 text-tag-acclaim",
  Superestimado: "tag-glow border-tag-overrated/70 bg-tag-overrated/15 text-tag-overrated",
  Subestimado: "tag-glow border-tag-underrated/70 bg-tag-underrated/15 text-tag-underrated",
  "Obra-Prima": "tag-glow border-tag-masterpiece/70 bg-tag-masterpiece/15 text-tag-masterpiece",
  Decepcionante: "tag-glow border-tag-disappointing/70 bg-tag-disappointing/15 text-tag-disappointing",
};

export const RATINGS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;
export const COMMENT_MAX = 140;

export type HotTake = {
  animeId: string;
  rating: number;
  tag: OpinionTag;
  comment: string;
  updatedAt: number;
};

export type HotTakeMap = Record<string, HotTake>;

export const STORAGE_KEY = "anime-hot-takes:v1";

export function isValidRating(value: number): boolean {
  return Number.isInteger(value) && value >= 1 && value <= 10;
}

export function isValidTag(value: string): value is OpinionTag {
  return (OPINION_TAGS as readonly string[]).includes(value);
}

export function loadHotTakes(storage: Pick<Storage, "getItem">): HotTakeMap {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as HotTakeMap;
    const clean: HotTakeMap = {};
    for (const [id, take] of Object.entries(parsed)) {
      if (take && isValidRating(take.rating) && isValidTag(take.tag)) {
        clean[id] = { ...take, comment: String(take.comment ?? "").slice(0, COMMENT_MAX) };
      }
    }
    return clean;
  } catch {
    return {};
  }
}

export function saveHotTakes(storage: Pick<Storage, "setItem">, takes: HotTakeMap) {
  storage.setItem(STORAGE_KEY, JSON.stringify(takes));
}

export const TAKE_SORTS = {
  recent: "Mais recentes",
  highest: "Maior Nota",
  lowest: "Menor Nota",
} as const;

export type TakeSort = keyof typeof TAKE_SORTS;
export type TagFilter = OpinionTag | "all";

/** Order the saved takes and keep only the chosen tag. Ties fall back to newest first. */
export function sortAndFilterTakes(
  takes: HotTake[],
  sort: TakeSort,
  tag: TagFilter = "all",
): HotTake[] {
  const list = tag === "all" ? [...takes] : takes.filter((t) => t.tag === tag);
  return list.sort((a, b) => {
    if (sort === "highest" && a.rating !== b.rating) return b.rating - a.rating;
    if (sort === "lowest" && a.rating !== b.rating) return a.rating - b.rating;
    return b.updatedAt - a.updatedAt;
  });
}
