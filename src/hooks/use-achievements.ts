import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";

import { evaluateAchievements } from "@/lib/achievements";
import { feedKeys, fetchAchievementStats } from "@/lib/cloud";

/**
 * Achievement progress of one user. Lives under `feedKeys.all`, so the feed's
 * refresh timer and every opinion save refresh it. `poll` re-checks periodically
 * (votes from other people arrive even when the feed is closed).
 */
export function useAchievements(userId: string | null, { poll = false } = {}) {
  const query = useQuery({
    queryKey: userId ? feedKeys.achievements(userId) : ["feed", "achievements", "none"],
    queryFn: () => fetchAchievementStats(userId!),
    enabled: Boolean(userId),
    staleTime: 30_000,
    refetchInterval: poll ? 60_000 : false,
  });
  const list = useMemo(() => (query.data ? evaluateAchievements(query.data) : null), [query.data]);
  return { list, isPending: query.isPending, isError: query.isError, refetch: query.refetch };
}
