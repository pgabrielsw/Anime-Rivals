/**
 * Profile achievements. Pure rules so thresholds are testable without the network.
 * "Mais de N" in the requirements means strictly greater than N.
 */

export type AchievementStats = {
  /** Finished blind-ranking rounds saved in the account. */
  rankingCount: number;
  /** Opinions (one per anime) the user has published. */
  takeCount: number;
  /** "Concordo" votes received across all of the user's opinions. */
  agreeReceived: number;
  /** Opinions that received more than CONTROVERSIAL_DISAGREE_OVER "Discordo" votes. */
  controversialTakes: number;
};

/** An opinion counts as "polêmica" when it has more than this many "Discordo". */
export const CONTROVERSIAL_DISAGREE_OVER = 5;

export type AchievementId =
  "primeiro-duelo" | "polemico-de-elite" | "critico-de-respeito" | "voz-da-razao";

type Definition = {
  id: AchievementId;
  emoji: string;
  title: string;
  /** Past tense, shown once unlocked ("Concluiu…"). */
  description: string;
  /** What to do to get it, shown while locked ("Conclua…"). */
  hint: string;
  /** Value of `progress` needed to unlock. */
  goal: number;
  progress: (s: AchievementStats) => number;
};

export const ACHIEVEMENTS: readonly Definition[] = [
  {
    id: "primeiro-duelo",
    emoji: "🥊",
    title: "Primeiro Duelo",
    description: "Fechou o primeiro ranking às cegas.",
    hint: "Feche seu primeiro ranking às cegas.",
    goal: 1,
    progress: (s) => s.rankingCount,
  },
  {
    id: "polemico-de-elite",
    emoji: "🌶️",
    title: "Polêmico de Elite",
    description: `Teve 5 opiniões com mais de ${CONTROVERSIAL_DISAGREE_OVER} pessoas discordando.`,
    hint: `Tenha 5 opiniões com mais de ${CONTROVERSIAL_DISAGREE_OVER} pessoas discordando.`,
    goal: 5,
    progress: (s) => s.controversialTakes,
  },
  {
    id: "critico-de-respeito",
    emoji: "🏆",
    title: "Crítico de Respeito",
    description: "Deu nota para mais de 10 animes.",
    hint: "Dê nota para mais de 10 animes.",
    goal: 11,
    progress: (s) => s.takeCount,
  },
  {
    id: "voz-da-razao",
    emoji: "🤝",
    title: "Voz da Razão",
    description: "Mais de 10 pessoas concordaram com você.",
    hint: "Receba mais de 10 “concordo” nas suas opiniões.",
    goal: 11,
    progress: (s) => s.agreeReceived,
  },
];

export type AchievementStatus = Definition & {
  current: number;
  unlocked: boolean;
  /** 0–100 for the progress bar. */
  percent: number;
};

export function evaluateAchievements(stats: AchievementStats): AchievementStatus[] {
  return ACHIEVEMENTS.map((a) => {
    const current = Math.max(0, a.progress(stats));
    return {
      ...a,
      current,
      unlocked: current >= a.goal,
      percent: Math.min(100, Math.round((current / a.goal) * 100)),
    };
  });
}

/** Stats from the user's opinions (with their reaction counts) and number of rankings. */
export function statsFromTakes(
  takes: { agree: number; disagree: number }[],
  rankingCount: number,
): AchievementStats {
  return {
    rankingCount,
    takeCount: takes.length,
    agreeReceived: takes.reduce((sum, t) => sum + t.agree, 0),
    controversialTakes: takes.filter((t) => t.disagree > CONTROVERSIAL_DISAGREE_OVER).length,
  };
}

/** Achievements unlocked now that were not in the previously seen list. */
export function newlyUnlocked(seen: readonly string[], unlocked: readonly AchievementId[]) {
  const known = new Set(seen);
  return unlocked.filter((id) => !known.has(id));
}

export const seenKey = (userId: string) => `anime-rivals:achievements:${userId}`;

/** Previously seen achievement ids; null when nothing was stored yet for this user. */
export function parseSeen(raw: string | null): string[] | null {
  if (raw === null) return null;
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : [];
  } catch {
    return [];
  }
}
