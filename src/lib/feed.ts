import { isValidRating, isValidTag, type OpinionTag } from "@/lib/hot-takes";

/**
 * Community feed rules: sort options, reaction toggling and row mapping.
 * Pure so they can be tested without the network.
 */

export const FEED_SORTS = {
  recentes: { label: "Mais Recentes" },
  polemicos: { label: "Mais Polêmicos" },
  aclamados: { label: "Mais Aclamados" },
} as const;

export type FeedSort = keyof typeof FEED_SORTS;
export const DEFAULT_FEED_SORT: FeedSort = "recentes";
export const FEED_PAGE_SIZE = 24;

export function isFeedSort(value: unknown): value is FeedSort {
  return typeof value === "string" && value in FEED_SORTS;
}

type OrderColumn = "created_at" | "agree_count" | "disagree_count";

/** Columns to order by, most important first (all descending). */
export function feedOrder(sort: FeedSort): OrderColumn[] {
  if (sort === "polemicos") return ["disagree_count", "created_at"];
  if (sort === "aclamados") return ["agree_count", "created_at"];
  return ["created_at"];
}

export type ReactionType = "agree" | "disagree";

export function isReactionType(value: unknown): value is ReactionType {
  return value === "agree" || value === "disagree";
}

/** Clicking the reaction you already gave removes it; otherwise it becomes your reaction. */
export function nextReaction(current: ReactionType | null, clicked: ReactionType) {
  return current === clicked ? null : clicked;
}

export type ReactionCounts = { agree: number; disagree: number };

/** Counts after one user changes their reaction from `prev` to `next`. */
export function applyReaction(
  counts: ReactionCounts,
  prev: ReactionType | null,
  next: ReactionType | null,
): ReactionCounts {
  const out = { ...counts };
  if (prev) out[prev] = Math.max(0, out[prev] - 1);
  if (next) out[next] += 1;
  return out;
}

/** Share of "Concordo" votes, 0–100; null when nobody voted yet. */
export function agreePercent({ agree, disagree }: ReactionCounts): number | null {
  const total = agree + disagree;
  return total === 0 ? null : Math.round((agree / total) * 100);
}

export type FeedItem = {
  id: string;
  userId: string;
  username: string;
  avatarUrl: string | null;
  anime: { id: string; title: string; image: string; genre: string; year: number | null };
  rating: number;
  tag: OpinionTag;
  comment: string;
  createdAt: number;
  counts: ReactionCounts;
};

export type FeedRow = {
  id: string | null;
  user_id: string | null;
  anime_id: string | null;
  anime_title: string | null;
  anime_image: string | null;
  anime_genre: string | null;
  anime_year: number | null;
  rating: number | null;
  tag: string | null;
  comment: string | null;
  created_at: string | null;
  username: string | null;
  avatar_url: string | null;
  agree_count: number | null;
  disagree_count: number | null;
};

export const ANONYMOUS_NAME = "Otaku misterioso";

export function rowToFeedItem(row: FeedRow): FeedItem | null {
  if (!row.id || !row.user_id || !row.anime_id || !row.anime_title) return null;
  if (row.rating === null || !isValidRating(row.rating)) return null;
  if (row.tag === null || !isValidTag(row.tag)) return null;
  return {
    id: row.id,
    userId: row.user_id,
    username: row.username?.trim() || ANONYMOUS_NAME,
    avatarUrl: row.avatar_url || null,
    anime: {
      id: row.anime_id,
      title: row.anime_title,
      image: row.anime_image ?? "",
      genre: row.anime_genre || "Anime",
      year: row.anime_year,
    },
    rating: row.rating,
    tag: row.tag,
    comment: row.comment ?? "",
    createdAt: row.created_at ? Date.parse(row.created_at) || 0 : 0,
    counts: { agree: row.agree_count ?? 0, disagree: row.disagree_count ?? 0 },
  };
}
