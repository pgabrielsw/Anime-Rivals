import { useCallback, useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { useAuth } from "@/hooks/use-auth";
import { cloudKeys, deleteHotTake, feedKeys, fetchHotTakes, upsertHotTakes } from "@/lib/cloud";
import { loadHotTakes, saveHotTakes, type HotTake, type HotTakeMap } from "@/lib/hot-takes";

/**
 * Opinions of the current visitor: the account's rows when signed in,
 * this browser's localStorage otherwise. Writes are optimistic in both modes.
 */
export function useHotTakes() {
  const { user, ready } = useAuth();
  const queryClient = useQueryClient();
  const [local, setLocal] = useState<HotTakeMap>({});
  const [localLoaded, setLocalLoaded] = useState(false);

  useEffect(() => {
    if (!ready || user) return;
    setLocal(loadHotTakes(window.localStorage));
    setLocalLoaded(true);
  }, [ready, user]);

  const cloud = useQuery({
    queryKey: user ? cloudKeys.hotTakes(user.id) : ["cloud", "hot-takes", "none"],
    queryFn: () => fetchHotTakes(user!.id),
    enabled: Boolean(user),
    staleTime: 60_000,
  });

  const writeLocal = useCallback((update: (prev: HotTakeMap) => HotTakeMap) => {
    setLocal((prev) => {
      const next = update(prev);
      saveHotTakes(window.localStorage, next);
      return next;
    });
  }, []);

  const writeCloud = useCallback(
    async (update: (prev: HotTakeMap) => HotTakeMap, request: () => Promise<void>) => {
      if (!user) return;
      const key = cloudKeys.hotTakes(user.id);
      await queryClient.cancelQueries({ queryKey: key });
      const before = queryClient.getQueryData<HotTakeMap>(key) ?? {};
      queryClient.setQueryData<HotTakeMap>(key, update(before));
      try {
        await request();
        void queryClient.invalidateQueries({ queryKey: feedKeys.all });
      } catch (err) {
        queryClient.setQueryData<HotTakeMap>(key, before);
        throw err;
      }
    },
    [user, queryClient],
  );

  /** Save or update; resolves false if the account could not store it. */
  const save = useCallback(
    async (take: Omit<HotTake, "updatedAt">): Promise<boolean> => {
      const full: HotTake = { ...take, updatedAt: Date.now() };
      const put = (prev: HotTakeMap) => ({ ...prev, [take.animeId]: full });
      if (!user) {
        writeLocal(put);
        return true;
      }
      try {
        await writeCloud(put, () => upsertHotTakes([take]));
        return true;
      } catch {
        return false;
      }
    },
    [user, writeLocal, writeCloud],
  );

  const remove = useCallback(
    async (animeId: string): Promise<boolean> => {
      const drop = (prev: HotTakeMap) => {
        const next = { ...prev };
        delete next[animeId];
        return next;
      };
      if (!user) {
        writeLocal(drop);
        return true;
      }
      try {
        await writeCloud(drop, () => deleteHotTake(user.id, animeId));
        return true;
      } catch {
        return false;
      }
    },
    [user, writeLocal, writeCloud],
  );

  return {
    mode: user ? ("cloud" as const) : ("local" as const),
    takes: user ? (cloud.data ?? {}) : local,
    ready: user ? cloud.isSuccess : ready && localLoaded,
    loading: user ? cloud.isPending : !localLoaded,
    error: user ? cloud.error : null,
    retry: () => void cloud.refetch(),
    save,
    remove,
  };
}
