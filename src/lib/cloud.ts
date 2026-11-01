import { supabase } from "@/integrations/supabase/client";
import type { HotTake, HotTakeMap } from "@/lib/hot-takes";
import {
  parseRankingData,
  rowsToTakeMap,
  takeToRow,
  type RankingData,
  type SavedRanking,
} from "@/lib/cloud-records";
import {
  feedOrder,
  isReactionType,
  rowToFeedItem,
  type FeedItem,
  type FeedSort,
  type ReactionType,
} from "@/lib/feed";

/**
 * Browser reads/writes. Opinions, rankings and profiles are publicly readable
 * (community feed), so every "mine" read filters by user id explicitly;
 * row-level security still limits writes to the caller's own rows.
 */

export type Profile = { username: string | null; avatarUrl: string | null; createdAt: string };

export const cloudKeys = {
  all: ["cloud"] as const,
  profile: (userId: string) => ["cloud", "profile", userId] as const,
  hotTakes: (userId: string) => ["cloud", "hot-takes", userId] as const,
  rankings: (userId: string) => ["cloud", "rankings", userId] as const,
  reactions: (userId: string) => ["cloud", "reactions", userId] as const,
};

export const feedKeys = {
  all: ["feed"] as const,
  list: (sort: FeedSort, limit: number) => ["feed", "list", sort, limit] as const,
  user: (userId: string) => ["feed", "user", userId] as const,
  publicProfile: (userId: string) => ["feed", "profile", userId] as const,
  publicRankings: (userId: string) => ["feed", "rankings", userId] as const,
};

function fail(error: { message: string } | null, what: string): never {
  console.error(what, error);
  throw new Error(what);
}

export async function fetchProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select("username, avatar_url, created_at")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) fail(error, "Não deu para carregar o perfil");
  return data
    ? { username: data.username, avatarUrl: data.avatar_url, createdAt: data.created_at }
    : null;
}

export async function updateUsername(userId: string, username: string) {
  const { error } = await supabase.from("profiles").update({ username }).eq("user_id", userId);
  if (error) fail(error, "Não deu para salvar o nome");
}

export async function fetchHotTakes(userId: string): Promise<HotTakeMap> {
  const { data, error } = await supabase
    .from("hot_takes")
    .select(
      "anime_id, anime_title, anime_image, anime_genre, anime_year, rating, tag, comment, updated_at",
    )
    .eq("user_id", userId)
    .order("updated_at", { ascending: false });
  if (error) fail(error, "Não deu para carregar suas opiniões");
  return rowsToTakeMap(data ?? []);
}

export async function upsertHotTakes(
  takes: Omit<HotTake, "updatedAt">[],
  { keepExisting = false } = {},
) {
  if (takes.length === 0) return;
  const { error } = await supabase.from("hot_takes").upsert(takes.map(takeToRow), {
    onConflict: "user_id,anime_id",
    ignoreDuplicates: keepExisting,
  });
  if (error) fail(error, "Não deu para salvar a opinião");
}

export async function deleteHotTake(userId: string, animeId: string) {
  const { error } = await supabase
    .from("hot_takes")
    .delete()
    .eq("user_id", userId)
    .eq("anime_id", animeId);
  if (error) fail(error, "Não deu para excluir a opinião");
}

export async function fetchRankings(userId: string): Promise<SavedRanking[]> {
  const { data, error } = await supabase
    .from("blind_rankings")
    .select("id, ranking_data, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) fail(error, "Não deu para carregar o histórico");
  const out: SavedRanking[] = [];
  for (const row of data ?? []) {
    const parsed = parseRankingData(row.ranking_data);
    if (parsed) out.push({ id: row.id, createdAt: Date.parse(row.created_at), ...parsed });
  }
  return out;
}

export async function saveRanking(data: RankingData) {
  const { error } = await supabase.from("blind_rankings").insert({ ranking_data: data });
  if (error) fail(error, "Não deu para salvar o ranking");
}

export async function deleteRanking(userId: string, id: string) {
  const { error } = await supabase
    .from("blind_rankings")
    .delete()
    .eq("user_id", userId)
    .eq("id", id);
  if (error) fail(error, "Não deu para excluir o ranking");
}

/* ---------- Community feed ---------- */

const FEED_COLUMNS =
  "id, user_id, anime_id, anime_title, anime_image, anime_genre, anime_year, rating, tag, comment, created_at, username, avatar_url, agree_count, disagree_count";

/** Everyone's opinions with author and reaction counts; `userId` narrows to one person. */
export async function fetchFeed({
  sort,
  limit,
  userId,
}: {
  sort: FeedSort;
  limit: number;
  userId?: string;
}): Promise<FeedItem[]> {
  let query = supabase.from("hot_take_feed").select(FEED_COLUMNS);
  if (userId) query = query.eq("user_id", userId);
  for (const column of feedOrder(sort)) {
    query = query.order(column, { ascending: false, nullsFirst: false });
  }
  const { data, error } = await query.order("id").limit(limit);
  if (error) fail(error, "Não deu para carregar o feed");
  const out: FeedItem[] = [];
  for (const row of data ?? []) {
    const item = rowToFeedItem(row);
    if (item) out.push(item);
  }
  return out;
}

/** The signed-in user's own reactions, by opinion id. */
export async function fetchMyReactions(userId: string): Promise<Record<string, ReactionType>> {
  const { data, error } = await supabase
    .from("hot_take_reactions")
    .select("hot_take_id, type")
    .eq("user_id", userId)
    .limit(5000);
  if (error) fail(error, "Não deu para carregar suas reações");
  const out: Record<string, ReactionType> = {};
  for (const row of data ?? []) if (isReactionType(row.type)) out[row.hot_take_id] = row.type;
  return out;
}

/** Set (or with `null`, remove) the user's reaction to one opinion. */
export async function setReaction(userId: string, hotTakeId: string, type: ReactionType | null) {
  const { error } =
    type === null
      ? await supabase
          .from("hot_take_reactions")
          .delete()
          .eq("user_id", userId)
          .eq("hot_take_id", hotTakeId)
      : await supabase
          .from("hot_take_reactions")
          .upsert(
            { user_id: userId, hot_take_id: hotTakeId, type },
            { onConflict: "hot_take_id,user_id" },
          );
  if (error) fail(error, "Não deu para registrar sua reação");
}
