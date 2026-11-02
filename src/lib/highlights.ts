import type { FeedItem } from "@/lib/feed";

/**
 * Community feed highlights: the week's most controversial opinion and the
 * anime crowned #1 most often in blind rankings. Pure rules, tested.
 */

export const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/** Share of "Discordo" votes, 0–100; 0 when nobody voted. */
export function disagreePercent({ agree, disagree }: FeedItem["counts"]) {
  const total = agree + disagree;
  return total === 0 ? 0 : Math.round((disagree / total) * 100);
}

/**
 * Opinion published in the last 7 days with the most "Discordo" votes;
 * ties go to the higher disagreement rate, then the newest.
 */
export function pickMostControversial(items: FeedItem[], now = Date.now()): FeedItem | null {
  const since = now - WEEK_MS;
  const candidates = items.filter((i) => i.createdAt >= since && i.counts.disagree > 0);
  candidates.sort(
    (a, b) =>
      b.counts.disagree - a.counts.disagree ||
      disagreePercent(b.counts) - disagreePercent(a.counts) ||
      b.createdAt - a.createdAt,
  );
  return candidates[0] ?? null;
}

export type Champion = {
  animeId: string;
  title: string;
  image: string;
  genre: string;
  firstPlaceCount: number;
  playerCount: number;
};

export type ChampionRow = {
  anime_id: string | null;
  anime_title: string | null;
  anime_image: string | null;
  anime_genre: string | null;
  first_place_count: number | null;
  player_count: number | null;
  last_crowned_at: string | null;
};

/** Most first places; ties go to more distinct players, then the most recently crowned. */
export function pickChampion(rows: ChampionRow[]): Champion | null {
  const valid = rows.filter((r) => r.anime_id && r.anime_title && (r.first_place_count ?? 0) > 0);
  valid.sort(
    (a, b) =>
      (b.first_place_count ?? 0) - (a.first_place_count ?? 0) ||
      (b.player_count ?? 0) - (a.player_count ?? 0) ||
      Date.parse(b.last_crowned_at ?? "") - Date.parse(a.last_crowned_at ?? ""),
  );
  const top = valid[0];
  if (!top) return null;
  return {
    animeId: top.anime_id!,
    title: top.anime_title!,
    image: top.anime_image ?? "",
    genre: top.anime_genre || "Anime",
    firstPlaceCount: top.first_place_count ?? 0,
    playerCount: top.player_count ?? 0,
  };
}
