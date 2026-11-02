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
import { supabase } from "@/integrations/supabase/client";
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

/** Re-fetch feed lists shortly after anyone reacts or posts (live counts). */
function useFeedLiveUpdates() {
  const queryClient = useQueryClient();
  const [live, setLive] = useState(false);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const refresh = () => {
      clearTimeout(timer);
      timer = setTimeout(() => void queryClient.invalidateQueries({ queryKey: feedKeys.all }), 400);
    };
    const channel = supabase
      .channel(`feed-${Math.random().toString(36).slice(2)}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "hot_take_reactions" },
        refresh,
      )
      .on("postgres_changes", { event: "*", schema: "public", table: "hot_takes" }, refresh)
      .subscribe((status) => setLive(status === "SUBSCRIBED"));
    return () => {
      clearTimeout(timer);
      void supabase.removeChannel(channel);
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
      toast("Entre para reagir às opiniões", {
        description: "Use sua conta Google — leva dois segundos.",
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
            <span className="text-neon">Comunidade</span>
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
            {live ? "Ao vivo" : "Conectando…"} · as opiniões mais quentes de todo mundo.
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
          message="Entre com sua conta Google para reagir e publicar suas opiniões aqui no feed."
        />
      )}

      {feed.isError && !feed.data ? (
        <ApiError
          error={feed.error}
          onRetry={() => void feed.refetch()}
          title="O feed não carregou"
          message="Não conseguimos buscar as opiniões da comunidade agora. Tente de novo."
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
          <p className="font-bold">Ninguém soltou uma opinião ainda.</p>
          <p className="text-sm text-muted-foreground">Seja a primeira treta da comunidade!</p>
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
