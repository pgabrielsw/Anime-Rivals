import { useEffect, useState } from "react";
import { getRouteApi, Link } from "@tanstack/react-router";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { Clock, Crown, Flame, Loader2, Swords, Users } from "lucide-react";
import { toast } from "sonner";

import { ApiError } from "@/components/ApiStatus";
import { GuestBanner } from "@/components/auth/GuestBanner";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { useReactions } from "@/hooks/use-reactions";
import { feedKeys, fetchFeed } from "@/lib/cloud";
import {
  DEFAULT_FEED_SORT,
  FEED_PAGE_SIZE,
  FEED_SORTS,
  type FeedItem,
  type FeedSort,
  type ReactionType,
} from "@/lib/feed";
import { cn } from "@/lib/utils";
import { FeedCard, FeedCardSkeleton } from "./FeedCard";
import { FeedHighlights } from "./FeedHighlights";
import { PublicProfileDialog, type ProfileTarget } from "./PublicProfileDialog";

const indexRoute = getRouteApi("/");

const SORT_ICONS = { recentes: Clock, polemicos: Swords, aclamados: Crown } as const;

const FEED_REFRESH_MS = 15_000;

/**
 * Re-fetch feed lists every few seconds while the page is visible, and right
 * away when the visitor comes back to it. Opinions and votes are owner-only in
 * the tables, so row change events would not reach other people.
 */
function useFeedLiveUpdates() {
  const queryClient = useQueryClient();
  const [live, setLive] = useState(false);

  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible") {
        void queryClient.invalidateQueries({ queryKey: feedKeys.all });
      }
    };
    const timer = setInterval(refresh, FEED_REFRESH_MS);
    document.addEventListener("visibilitychange", refresh);
    setLive(true);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [queryClient]);

  return live;
}

/** "Feed da Comunidade": everyone's latest opinions with agree/disagree reactions. */
export function CommunityFeed() {
  const { ordem: sort = DEFAULT_FEED_SORT } = indexRoute.useSearch();
  const navigate = indexRoute.useNavigate();
  const { user, ready } = useAuth();
  const { mine, pending, react } = useReactions();
  const live = useFeedLiveUpdates();
  const [page, setPage] = useState<{ sort: FeedSort; limit: number }>({
    sort,
    limit: FEED_PAGE_SIZE,
  });
  const limit = page.sort === sort ? page.limit : FEED_PAGE_SIZE;
  const [profile, setProfile] = useState<ProfileTarget | null>(null);

  const feed = useQuery({
    queryKey: feedKeys.list(sort, limit),
    queryFn: () => fetchFeed({ sort, limit }),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });

  const setSort = (next: FeedSort) =>
    void navigate({
      search: (prev) => {
        const { ordem: _drop, ...rest } = prev;
        return next === DEFAULT_FEED_SORT ? rest : { ...rest, ordem: next };
      },
      replace: true,
      resetScroll: false,
    });

  const handleReact = (item: FeedItem, type: ReactionType) => {
    if (!user) {
      toast("Entre para dar sua opinião sobre essa", {
        description: "Criar conta leva menos de um minuto.",
        action: { label: "Entrar", onClick: () => void navigate({ to: "/auth" }) },
      });
      return;
    }
    void react(item, type);
  };

  const items = feed.data ?? [];
  const hasMore = items.length >= limit;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="flex items-center gap-2 font-display text-2xl uppercase sm:text-3xl">
            <Users className="h-6 w-6 text-highlight" /> Feed da{" "}
            <span className="text-neon">comunidade</span>
          </h2>
          <p className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
            <span
              className={cn(
                "inline-block h-2 w-2 rounded-full",
                live
                  ? "animate-pulse bg-tag-acclaim shadow-[0_0_8px_var(--tag-acclaim)]"
                  : "bg-muted",
              )}
              aria-hidden
            />
            {live ? "Ao vivo" : "Conectando…"} · o que outros fãs estão achando dos animes.
          </p>
        </div>
        <div
          className="glass grid grid-cols-3 gap-1 rounded-xl p-1"
          role="group"
          aria-label="Ordenar feed"
        >
          {(Object.keys(FEED_SORTS) as FeedSort[]).map((key) => {
            const Icon = SORT_ICONS[key];
            const active = key === sort;
            return (
              <button
                key={key}
                type="button"
                aria-pressed={active}
                onClick={() => setSort(key)}
                className={cn(
                  "flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 font-hud text-[10px] font-bold uppercase leading-tight transition-all sm:px-4 sm:text-xs",
                  active
                    ? "bg-neon text-primary-foreground shadow-neon"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" /> {FEED_SORTS[key].label}
              </button>
            );
          })}
        </div>
      </div>

      <FeedHighlights
        onOpenProfile={(item) =>
          setProfile({ id: item.userId, name: item.username, avatarUrl: item.avatarUrl })
        }
      />

      {ready && !user && (
        <GuestBanner
          title="Entre na conversa"
          message="Com uma conta você concorda, discorda e publica suas próprias opiniões aqui."
        />
      )}

      {feed.isError && !feed.data ? (
        <ApiError
          error={feed.error}
          onRetry={() => void feed.refetch()}
          title="O feed não carregou"
          message="As opiniões da comunidade não chegaram agora. Tente de novo em instantes."
        />
      ) : feed.isPending ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <FeedCardSkeleton key={i} />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-glass-border p-10 text-center scanlines">
          <Flame className="h-10 w-10 text-neon-pink" />
          <p className="font-bold">O feed ainda está vazio.</p>
          <p className="text-sm text-muted-foreground">Que tal compartilhar a primeira opinião?</p>
          <Button asChild variant="hot" size="sm">
            <Link to="/" search={{ tab: "opinioes" }}>
              <Flame /> Dar minha opinião
            </Link>
          </Button>
        </div>
      ) : (
        <>
          <div
            className={cn(
              "grid gap-4 transition-opacity md:grid-cols-2 xl:grid-cols-3",
              feed.isPlaceholderData && "opacity-60",
            )}
          >
            {items.map((item) => (
              <FeedCard
                key={item.id}
                item={item}
                myReaction={mine[item.id] ?? null}
                isOwn={item.userId === user?.id}
                pending={pending === item.id}
                onReact={(type) => handleReact(item, type)}
                onOpenProfile={() =>
                  setProfile({ id: item.userId, name: item.username, avatarUrl: item.avatarUrl })
                }
              />
            ))}
          </div>
          {hasMore && (
            <div className="flex justify-center">
              <Button
                variant="neon"
                disabled={feed.isFetching}
                onClick={() => setPage({ sort, limit: limit + FEED_PAGE_SIZE })}
              >
                {feed.isFetching && <Loader2 className="animate-spin" />} Carregar mais
              </Button>
            </div>
          )}
        </>
      )}

      <PublicProfileDialog target={profile} onClose={() => setProfile(null)} />
    </div>
  );
}
