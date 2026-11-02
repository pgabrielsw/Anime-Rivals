import { describe, expect, it } from "vitest";

import {
  evaluateAchievements,
  newlyUnlocked,
  parseSeen,
  statsFromTakes,
  type AchievementStats,
} from "@/lib/achievements";
import type { FeedItem } from "@/lib/feed";
import { pickChampion, pickMostControversial, WEEK_MS } from "@/lib/highlights";

const base: AchievementStats = {
  rankingCount: 0,
  takeCount: 0,
  agreeReceived: 0,
  controversialTakes: 0,
};
const unlocked = (s: Partial<AchievementStats>) =>
  evaluateAchievements({ ...base, ...s })
    .filter((a) => a.unlocked)
    .map((a) => a.id);

describe("achievements", () => {
  it("Primeiro Duelo unlocks with the first finished ranking", () => {
    expect(unlocked({ rankingCount: 0 })).not.toContain("primeiro-duelo");
    expect(unlocked({ rankingCount: 1 })).toContain("primeiro-duelo");
  });

  it("Polêmico de Elite needs 5 opinions with more than 5 Discordo each", () => {
    const takes = (n: number, disagree: number) =>
      Array.from({ length: n }, () => ({ agree: 0, disagree }));
    expect(statsFromTakes(takes(5, 5), 0).controversialTakes).toBe(0);
    expect(statsFromTakes(takes(5, 6), 0).controversialTakes).toBe(5);
    expect(unlocked({ controversialTakes: 4 })).not.toContain("polemico-de-elite");
    expect(unlocked({ controversialTakes: 5 })).toContain("polemico-de-elite");
  });

  it("Crítico de Respeito needs more than 10 rated anime", () => {
    expect(unlocked({ takeCount: 10 })).not.toContain("critico-de-respeito");
    expect(unlocked({ takeCount: 11 })).toContain("critico-de-respeito");
  });

  it("Voz da Razão needs more than 10 Concordo received in total", () => {
    const stats = statsFromTakes(
      [
        { agree: 6, disagree: 0 },
        { agree: 5, disagree: 2 },
      ],
      0,
    );
    expect(stats.agreeReceived).toBe(11);
    expect(unlocked({ agreeReceived: 10 })).not.toContain("voz-da-razao");
    expect(unlocked({ agreeReceived: 11 })).toContain("voz-da-razao");
  });

  it("announces only achievements not seen before", () => {
    expect(newlyUnlocked(["primeiro-duelo"], ["primeiro-duelo", "voz-da-razao"])).toEqual([
      "voz-da-razao",
    ]);
    expect(parseSeen(null)).toBeNull();
    expect(parseSeen("garbage")).toEqual([]);
  });
});

const NOW = Date.parse("2026-11-02T00:00:00Z");
const take = (id: string, agree: number, disagree: number, ageMs = 0): FeedItem => ({
  id,
  userId: "u",
  username: "x",
  avatarUrl: null,
  anime: { id, title: id, image: "", genre: "Anime", year: null },
  rating: 5,
  tag: "Superestimado",
  comment: "",
  createdAt: NOW - ageMs,
  counts: { agree, disagree },
});

describe("feed highlights", () => {
  it("weekly hot take is the one with most Discordo from the last 7 days", () => {
    const old = take("old", 0, 50, WEEK_MS + 1);
    const a = take("a", 10, 4);
    const b = take("b", 1, 6);
    expect(pickMostControversial([old, a, b], NOW)?.id).toBe("b");
  });

  it("weekly hot take ties go to the higher disagreement rate", () => {
    expect(pickMostControversial([take("a", 9, 3), take("b", 1, 3)], NOW)?.id).toBe("b");
    expect(pickMostControversial([take("a", 4, 0)], NOW)).toBeNull();
  });

  it("champion is the anime with most first places", () => {
    const row = (id: string, firsts: number, players: number) => ({
      anime_id: id,
      anime_title: id,
      anime_image: "",
      anime_genre: null,
      first_place_count: firsts,
      player_count: players,
      last_crowned_at: "2026-11-01T00:00:00Z",
    });
    expect(pickChampion([row("a", 2, 2), row("b", 3, 1)])?.animeId).toBe("b");
    expect(pickChampion([row("a", 3, 1), row("b", 3, 2)])?.animeId).toBe("b");
    expect(pickChampion([])).toBeNull();
  });
});
