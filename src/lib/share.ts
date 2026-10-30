import type { Anime } from "@/data/animes";
import type { HotTake } from "@/lib/hot-takes";
import type { Slots } from "@/lib/blind-ranking";

export const APP_NAME = "Anime Hot Takes & Blind Ranking";
export const SIGNATURE_KEY = "anime-hot-takes:signature";
export const SIGNATURE_MAX = 32;

export function normalizeSignature(value: string): string {
  return value.replace(/\s+/g, " ").trimStart().slice(0, SIGNATURE_MAX);
}

/** Plain-text version of a finished ranking, ready to paste anywhere. */
export function formatRankingText(slots: Slots, signature = ""): string {
  const lines = slots.map((anime, index) => {
    const position = `${index + 1}º`;
    if (!anime) return `${position} —`;
    const crown = index === 0 ? "👑 " : "";
    return `${crown}${position} ${anime.title} (${anime.genre})`;
  });
  const sign = signature.trim();
  return [
    "🏆 MEU TOP 10 ÀS CEGAS",
    "",
    ...lines,
    "",
    "Montado às cegas, sem arrependimentos.",
    ...(sign ? [`— ${sign}`] : []),
    `via ${APP_NAME}`,
  ].join("\n");
}

/** Plain-text version of one hot take. */
export function formatHotTakeText(anime: Anime, take: HotTake, signature = ""): string {
  const sign = signature.trim();
  return [
    `🔥 HOT TAKE — ${anime.title}`,
    `Nota: ${take.rating}/10 · ${take.tag}`,
    ...(take.comment ? [`"${take.comment}"`] : []),
    ...(sign ? [`— ${sign}`] : []),
    `via ${APP_NAME}`,
  ].join("\n");
}

export function fileSlug(value: string): string {
  return (
    value
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "anime"
  );
}
