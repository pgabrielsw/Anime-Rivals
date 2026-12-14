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
import { statsFromTakes, type AchievementStats } from "@/lib/achievements";
import { pickChampion, pickMostControversial, WEEK_MS, type Champion } from "@/lib/highlights";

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
  achievements: (userId: string) => ["feed", "achievements", userId] as const,
  weeklyHotTake: ["feed", "highlights", "week"] as const,
  champion: ["feed", "highlights", "champion"] as const,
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

/**
 * The signed-in user's id, sent explicitly on every insert so writes never
 * depend on a `default auth.uid()` in the database (RLS still checks it).
 */
async function requireUserId(what: string): Promise<string> {
  const { data } = await supabase.auth.getSession();
  const id = data.session?.user.id;
  if (!id) fail({ message: "not signed in" }, what);
  return id;
}

export async function upsertHotTakes(
  takes: Omit<HotTake, "updatedAt">[],
  { keepExisting = false } = {},
) {
  if (takes.length === 0) return;
  const userId = await requireUserId("Não deu para salvar a opinião");
  const rows = takes.map((take) => ({ ...takeToRow(take), user_id: userId }));
  const { error } = await supabase.from("hot_takes").upsert(rows, {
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

function toSavedRankings(
  rows: { id: string | null; ranking_data: unknown; created_at: string | null }[],
): SavedRanking[] {
  const out: SavedRanking[] = [];
  for (const row of rows) {
    if (!row.id || !row.created_at) continue;
    const parsed = parseRankingData(row.ranking_data);
    if (parsed) out.push({ id: row.id, createdAt: Date.parse(row.created_at), ...parsed });
  }
  return out;
}

/** The signed-in user's own ranking history (owner-only table). */
export async function fetchRankings(userId: string): Promise<SavedRanking[]> {
  const { data, error } = await supabase
    .from("blind_rankings")
    .select("id, ranking_data, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) fail(error, "Não deu para carregar o histórico");
  return toSavedRankings(data ?? []);
}

/** Anyone's finished rankings, through the public read-only view. */
export async function fetchPublicRankings(userId: string): Promise<SavedRanking[]> {
  const { data, error } = await supabase
    .from("public_blind_rankings")
    .select("id, ranking_data, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) fail(error, "Não deu para carregar o histórico");
  return toSavedRankings(data ?? []);
}

/** Name/avatar of someone who has published something (public view). */
export async function fetchPublicProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from("public_profiles")
    .select("username, avatar_url, created_at")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) fail(error, "Não deu para carregar o perfil");
  return data?.created_at
    ? { username: data.username, avatarUrl: data.avatar_url, createdAt: data.created_at }
    : null;
}

export async function saveRanking(data: RankingData) {
  const userId = await requireUserId("Não deu para salvar o ranking");
  const { error } = await supabase
    .from("blind_rankings")
    .insert({ user_id: userId, ranking_data: data });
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

/* ---------- Achievements & highlights ---------- */

/** Numbers behind the profile achievements of one user. */
export async function fetchAchievementStats(userId: string): Promise<AchievementStats> {
  const [takes, rankings] = await Promise.all([
    supabase
      .from("hot_take_feed")
      .select("agree_count, disagree_count")
      .eq("user_id", userId)
      .limit(5000),
    supabase
      .from("blind_rankings")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId),
  ]);
  if (takes.error) fail(takes.error, "Não deu para carregar suas conquistas");
  if (rankings.error) fail(rankings.error, "Não deu para carregar suas conquistas");
  return statsFromTakes(
    (takes.data ?? []).map((r) => ({ agree: r.agree_count ?? 0, disagree: r.disagree_count ?? 0 })),
    rankings.count ?? 0,
  );
}

/** The opinion published in the last 7 days with the most "Discordo" votes. */
export async function fetchWeeklyHotTake(now = Date.now()): Promise<FeedItem | null> {
  const { data, error } = await supabase
    .from("hot_take_feed")
    .select(FEED_COLUMNS)
    .gte("created_at", new Date(now - WEEK_MS).toISOString())
    .gt("disagree_count", 0)
    .order("disagree_count", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(25);
  if (error) fail(error, "Não deu para carregar o destaque da semana");
  const items: FeedItem[] = [];
  for (const row of data ?? []) {
    const item = rowToFeedItem(row);
    if (item) items.push(item);
  }
  return pickMostControversial(items, now);
}

/** The anime placed in slot #1 most often across everyone's rankings. */
export async function fetchChampion(): Promise<Champion | null> {
  const { data, error } = await supabase
    .from("blind_ranking_champions")
    .select(
      "anime_id, anime_title, anime_image, anime_genre, first_place_count, player_count, last_crowned_at",
    )
    .order("first_place_count", { ascending: false })
    .order("player_count", { ascending: false })
    .order("last_crowned_at", { ascending: false })
    .limit(5);
  if (error) fail(error, "Não deu para carregar o campeão");
  return pickChampion(data ?? []);
}
