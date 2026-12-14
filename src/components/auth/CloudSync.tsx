import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { useAuth } from "@/hooks/use-auth";
import { cloudKeys, feedKeys, fetchHotTakes, saveRanking, upsertHotTakes } from "@/lib/cloud";
import { PENDING_RANKING_KEY, readPendingRanking, takesToImport } from "@/lib/cloud-records";
import { STORAGE_KEY, loadHotTakes } from "@/lib/hot-takes";

/**
 * After sign-in, moves what the visitor did in this browser into the account:
 * opinions saved locally and the last finished ranking. Renders nothing.
 */
export function CloudSync() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const syncedFor = useRef<string | null>(null);

  useEffect(() => {
    if (!user || syncedFor.current === user.id) return;
    syncedFor.current = user.id;
    const storage = window.localStorage;

    void (async () => {
      const local = loadHotTakes(storage);
      if (Object.keys(local).length > 0) {
        try {
          const cloud = await queryClient.fetchQuery({
            queryKey: cloudKeys.hotTakes(user.id),
            queryFn: () => fetchHotTakes(user.id),
          });
          const fresh = takesToImport(local, cloud);
          await upsertHotTakes(fresh, { keepExisting: true });
          storage.removeItem(STORAGE_KEY);
          await queryClient.invalidateQueries({ queryKey: cloudKeys.hotTakes(user.id) });
          if (fresh.length > 0) {
            toast.success(
              fresh.length === 1
                ? "A opinião que você deu antes de entrar agora está na sua conta"
                : `As ${fresh.length} opiniões que você deu antes de entrar agora estão na sua conta`,
            );
          }
        } catch (err) {
          console.error(err);
          toast.error(
            "Não deu para levar suas opiniões para a conta agora, mas elas continuam salvas neste navegador.",
          );
        }
      }

      const pending = readPendingRanking(storage);
      if (pending) {
        try {
          await saveRanking(pending);
          storage.removeItem(PENDING_RANKING_KEY);
          await queryClient.invalidateQueries({ queryKey: cloudKeys.rankings(user.id) });
          void queryClient.invalidateQueries({ queryKey: feedKeys.achievements(user.id) });
          void queryClient.invalidateQueries({ queryKey: feedKeys.champion });
          toast.success("Seu último Top 10 foi salvo no histórico");
        } catch (err) {
          console.error(err);
        }
      }
    })();
  }, [user, queryClient]);

  return null;
}
