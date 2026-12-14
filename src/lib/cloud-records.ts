import type { Anime } from "@/data/animes";
import { SLOT_COUNT, isRankingMode, type RankingMode, type Slots } from "@/lib/blind-ranking";
import {
  COMMENT_MAX,
  isValidRating,
  isValidTag,
  type HotTake,
  type HotTakeMap,
} from "@/lib/hot-takes";
import { RANKING_FILTERS, type RankingFilterId } from "@/lib/jikan";

/**
 * Pure conversions between the app's objects and the cloud rows
 * (`hot_takes`, `blind_rankings`). No network here, so they are easy to test.
 */

export type HotTakeRow = {
  anime_id: string;
  anime_title: string;
  anime_image: string;
  anime_genre: string | null;
  anime_year: number | null;
  rating: number;
  tag: string;
  comment: string;
  updated_at?: string;
};

export function takeToRow(take: Omit<HotTake, "updatedAt">): HotTakeRow {
  return {
    anime_id: take.animeId,
    anime_title: take.anime.title,
    anime_image: take.anime.image,
    anime_genre: take.anime.genre || null,
    anime_year: take.anime.year,
    rating: take.rating,
    tag: take.tag,
    comment: take.comment.trim().slice(0, COMMENT_MAX),
  };
}

export function rowToTake(row: HotTakeRow): HotTake | null {
  if (!isValidRating(row.rating) || !isValidTag(row.tag)) return null;
  return {
    animeId: row.anime_id,
    anime: {
      id: row.anime_id,
      title: row.anime_title,
      image: row.anime_image,
      genre: row.anime_genre || "Anime",
      year: row.anime_year,
    },
    rating: row.rating,
    tag: row.tag,
    comment: row.comment ?? "",
    updatedAt: row.updated_at ? Date.parse(row.updated_at) || 0 : 0,
  };
}

export function rowsToTakeMap(rows: HotTakeRow[]): HotTakeMap {
  const map: HotTakeMap = {};
  for (const row of rows) {
    const take = rowToTake(row);
    if (take) map[take.animeId] = take;
  }
  return map;
}

/** Local (guest) takes that are not in the account yet — the account's version wins. */
export function takesToImport(local: HotTakeMap, cloud: HotTakeMap): HotTake[] {
  return Object.values(local).filter((t) => !cloud[t.animeId]);
}

/* ---------- Top 10 rankings (table `blind_rankings`) ---------- */

export type RankingData = {
  version: 1;
  /** Missing in rankings saved before "Do meu jeito" existed — those were all "surpresa". */
  mode?: RankingMode;
  /** Pool used in "surpresa"; null for "manual". */
  filter: RankingFilterId | null;
  slots: { position: number; anime: Anime }[];
};

export type SavedRanking = {
  id: string;
  createdAt: number;
  mode: RankingMode;
  filter: RankingFilterId | null;
  slots: Anime[];
};

/** JSON stored in `blind_rankings.ranking_data`; null unless all 10 slots are filled. */
export function buildRankingData(
  slots: Slots,
  mode: RankingMode,
  filter: RankingFilterId | null,
): RankingData | null {
  if (slots.length !== SLOT_COUNT || slots.some((a) => !a)) return null;
  return {
    version: 1,
    mode,
    filter: mode === "surpresa" ? filter : null,
    slots: slots.map((anime, i) => ({ position: i + 1, anime: anime! })),
  };
}

function isAnime(value: unknown): value is Anime {
  const a = value as Anime | null;
  return Boolean(
    a && typeof a.id === "string" && typeof a.title === "string" && typeof a.image === "string",
  );
}

/** Read a stored ranking back, ordered 1º→10º. Returns null for malformed data. */
export function parseRankingData(
  value: unknown,
): { mode: RankingMode; filter: RankingFilterId | null; slots: Anime[] } | null {
  const data = value as Partial<RankingData> | null;
  if (!data || !Array.isArray(data.slots) || data.slots.length !== SLOT_COUNT) return null;
  const ordered = [...data.slots].sort((a, b) => (a?.position ?? 0) - (b?.position ?? 0));
  const slots: Anime[] = [];
  for (const [i, slot] of ordered.entries()) {
    if (!slot || slot.position !== i + 1 || !isAnime(slot.anime)) return null;
    slots.push({
      ...slot.anime,
      genre: slot.anime.genre || "Anime",
      year: slot.anime.year ?? null,
    });
  }
  const filter = data.filter && data.filter in RANKING_FILTERS ? data.filter : null;
  const mode = isRankingMode(data.mode) ? data.mode : "surpresa";
  return { mode, filter, slots };
}

/* ---------- Pending guest ranking ---------- */

export const PENDING_RANKING_KEY = "anime-rivals:pending-ranking";

export function readPendingRanking(storage: Pick<Storage, "getItem">): RankingData | null {
  try {
    const raw = storage.getItem(PENDING_RANKING_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as RankingData;
    return parseRankingData(data) ? data : null;
  } catch {
    return null;
  }
}
