import { useCallback, useState } from "react";
import { useQuery, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { toast } from "sonner";

import { useAuth } from "@/hooks/use-auth";
import { cloudKeys, fetchMyReactions, setReaction } from "@/lib/cloud";
import { applyReaction, nextReaction, type FeedItem, type ReactionType } from "@/lib/feed";

type ReactionMap = Record<string, ReactionType>;

/** Feed lists that show reaction counts ("feed/list/…" and "feed/user/…"). */
const isFeedList = (key: QueryKey) => key[0] === "feed" && (key[1] === "list" || key[1] === "user");

/** The signed-in user's "Concordo"/"Discordo" votes, with optimistic toggling. */
export function useReactions() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [pending, setPending] = useState<string | null>(null);

  const mine = useQuery({
    queryKey: user ? cloudKeys.reactions(user.id) : ["cloud", "reactions", "none"],
    queryFn: () => fetchMyReactions(user!.id),
    enabled: Boolean(user),
    staleTime: 60_000,
  });

  const react = useCallback(
    async (item: FeedItem, clicked: ReactionType) => {
      if (!user) return;
      const key = cloudKeys.reactions(user.id);
      const before = queryClient.getQueryData<ReactionMap>(key) ?? {};
      const prev = before[item.id] ?? null;
      const next = nextReaction(prev, clicked);

      const predicate = { predicate: (q: { queryKey: QueryKey }) => isFeedList(q.queryKey) };
      await queryClient.cancelQueries(predicate);
      const lists = queryClient.getQueriesData<FeedItem[]>(predicate);
      queryClient.setQueriesData<FeedItem[]>(predicate, (list) =>
        list?.map((i) =>
          i.id === item.id ? { ...i, counts: applyReaction(i.counts, prev, next) } : i,
        ),
      );
      const after = { ...before };
      if (next) after[item.id] = next;
      else delete after[item.id];
      queryClient.setQueryData<ReactionMap>(key, after);

      setPending(item.id);
      try {
        await setReaction(user.id, item.id, next);
        toast.success(
          next === "agree"
            ? "Você concorda com essa opinião"
            : next === "disagree"
              ? "Você discorda dessa opinião"
              : "Reação desfeita",
          { id: "reaction", description: item.anime.title, duration: 2000 },
        );
      } catch {
        for (const [listKey, data] of lists) queryClient.setQueryData(listKey, data);
        queryClient.setQueryData<ReactionMap>(key, before);
        toast.error("Sua reação não foi registrada. Tente de novo.");
      } finally {
        setPending(null);
      }
    },
    [user, queryClient],
  );

  return { mine: mine.data ?? {}, pending, react, userId: user?.id ?? null };
}
