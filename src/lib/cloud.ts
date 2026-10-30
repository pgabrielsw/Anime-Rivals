import { supabase } from "@/integrations/supabase/client";
import type { HotTake, HotTakeMap } from "@/lib/hot-takes";
import {
  parseRankingData,
  rowsToTakeMap,
  takeToRow,
  type RankingData,
  type SavedRanking,
} from "@/lib/cloud-records";

/**
 * Browser reads/writes for the signed-in user. Row-level security limits every
 * query to the caller's own rows, so no user id filter is trusted from here.
 */

export type Profile = { username: string | null; avatarUrl: string | null; createdAt: string };

export const cloudKeys = {
  all: ["cloud"] as const,
  profile: (userId: string) => ["cloud", "profile", userId] as const,
  hotTakes: (userId: string) => ["cloud", "hot-takes", userId] as const,
  rankings: (userId: string) => ["cloud", "rankings", userId] as const,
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
  if (error) fail(error, "Não deu para carregar seu perfil");
  return data
    ? { username: data.username, avatarUrl: data.avatar_url, createdAt: data.created_at }
    : null;
}

export async function updateUsername(userId: string, username: string) {
  const { error } = await supabase.from("profiles").update({ username }).eq("user_id", userId);
  if (error) fail(error, "Não deu para salvar o nome");
}

export async function fetchHotTakes(): Promise<HotTakeMap> {
  const { data, error } = await supabase
    .from("hot_takes")
    .select(
      "anime_id, anime_title, anime_image, anime_genre, anime_year, rating, tag, comment, updated_at",
    )
    .order("updated_at", { ascending: false });
  if (error) fail(error, "Não deu para carregar suas opiniões");
  return rowsToTakeMap(data ?? []);
}

export async function upsertHotTakes(
  takes: Omit<HotTake, "updatedAt">[],
  { keepExisting = false } = {},
) {
  if (takes.length === 0) return;
  const { error } = await supabase
    .from("hot_takes")
    .upsert(takes.map(takeToRow), {
      onConflict: "user_id,anime_id",
      ignoreDuplicates: keepExisting,
    });
  if (error) fail(error, "Não deu para salvar a opinião");
}

export async function deleteHotTake(animeId: string) {
  const { error } = await supabase.from("hot_takes").delete().eq("anime_id", animeId);
  if (error) fail(error, "Não deu para excluir a opinião");
}

export async function fetchRankings(): Promise<SavedRanking[]> {
  const { data, error } = await supabase
    .from("blind_rankings")
    .select("id, ranking_data, created_at")
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) fail(error, "Não deu para carregar seu histórico");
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

export async function deleteRanking(id: string) {
  const { error } = await supabase.from("blind_rankings").delete().eq("id", id);
  if (error) fail(error, "Não deu para excluir o ranking");
}
