import type { Anime } from "@/data/animes";
import type { HotTake } from "@/lib/hot-takes";
import type { RankingMode, Slots } from "@/lib/blind-ranking";

export const APP_NAME = "Anime Rivals";
export const SIGNATURE_KEY = "anime-hot-takes:signature";
export const SIGNATURE_MAX = 32;

export function normalizeSignature(value: string): string {
  return value.replace(/\s+/g, " ").trimStart().slice(0, SIGNATURE_MAX);
}

/** One line under the title of a shared Top 10, by how it was built. */
export const RANKING_TAGLINE: Record<RankingMode, string> = {
  manual: "Os meus 10 favoritos, na minha ordem.",
  surpresa: "Montado no modo surpresa, sem saber o que vinha a seguir.",
};

/** Plain-text version of a finished ranking, ready to paste anywhere. */
export function formatRankingText(
  slots: Slots,
  signature = "",
  mode: RankingMode = "manual",
): string {
  const lines = slots.map((anime, index) => {
    const position = `${index + 1}º`;
    if (!anime) return `${position} —`;
    return `${position} ${anime.title} (${anime.genre})`;
  });
  const sign = signature.trim();
  return [
    "Meu Top 10 de animes",
    "",
    ...lines,
    "",
    RANKING_TAGLINE[mode],
    ...(sign ? [`— ${sign}`] : []),
    `via ${APP_NAME}`,
  ].join("\n");
}

/** Plain-text version of one hot take. */
export function formatHotTakeText(anime: Anime, take: HotTake, signature = ""): string {
  const sign = signature.trim();
  return [
    `Minha opinião sobre ${anime.title}`,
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
