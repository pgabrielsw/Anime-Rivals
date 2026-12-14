import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

import type { SaveState } from "@/components/blind/RoundSaveStatus";
import { useAuth } from "@/hooks/use-auth";
import type { RankingMode, Slots } from "@/lib/blind-ranking";
import { cloudKeys, feedKeys, saveRanking } from "@/lib/cloud";
import { PENDING_RANKING_KEY, buildRankingData } from "@/lib/cloud-records";
import type { RankingFilterId } from "@/lib/jikan";

/**
 * Saves a finished Top 10 to the account's history (both modes share this).
 * Visitors keep the last one in this browser until they sign in (`CloudSync`).
 */
export function useRecordRanking() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [saveState, setSaveState] = useState<SaveState>("idle");

  const record = async (slots: Slots, mode: RankingMode, filter: RankingFilterId | null) => {
    const data = buildRankingData(slots, mode, filter);
    if (!data) return;
    if (!user) {
      window.localStorage.setItem(PENDING_RANKING_KEY, JSON.stringify(data));
      setSaveState("guest");
      return;
    }
    setSaveState("saving");
    try {
      await saveRanking(data);
      setSaveState("saved");
      void queryClient.invalidateQueries({ queryKey: cloudKeys.rankings(user.id) });
      void queryClient.invalidateQueries({ queryKey: feedKeys.achievements(user.id) });
      void queryClient.invalidateQueries({ queryKey: feedKeys.champion });
    } catch {
      setSaveState("error");
    }
  };

  return { saveState, record, resetSaveState: () => setSaveState("idle") };
}
