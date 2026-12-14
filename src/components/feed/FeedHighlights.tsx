import { useQuery } from "@tanstack/react-query";
import { Crown, Flame, ThumbsDown } from "lucide-react";

import { CoverImage } from "@/components/CoverImage";
import { UserAvatar } from "@/components/auth/UserAvatar";
import { RatingSeal } from "@/components/hottakes/RatingSeal";
import { Badge } from "@/components/ui/badge";
import { feedKeys, fetchChampion, fetchWeeklyHotTake } from "@/lib/cloud";
import type { FeedItem } from "@/lib/feed";
import { disagreePercent } from "@/lib/highlights";
import { TAG_STYLES } from "@/lib/hot-takes";
import { cn } from "@/lib/utils";

/** Banner on top of the feed: week's most controversial opinion + blind-ranking champion. */
export function FeedHighlights({ onOpenProfile }: { onOpenProfile: (item: FeedItem) => void }) {
  const weekly = useQuery({
    queryKey: feedKeys.weeklyHotTake,
    queryFn: () => fetchWeeklyHotTake(),
    staleTime: 60_000,
  });
  const champion = useQuery({
    queryKey: feedKeys.champion,
    queryFn: fetchChampion,
    staleTime: 60_000,
  });

  return (
    <section aria-label="Destaques da comunidade" className="grid gap-4 md:grid-cols-2">
      <HighlightFrame
        icon={<Flame className="h-4 w-4" />}
        label="Opinião mais contestada da semana"
        tone="pink"
      >
        {weekly.isPending ? (
          <HighlightSkeleton />
        ) : weekly.isError ? (
          <Quiet text="O destaque da semana não carregou agora." />
        ) : !weekly.data ? (
          <Quiet text="Nenhuma opinião dividiu a comunidade essa semana. Que tal compartilhar a sua?" />
        ) : (
          <WeeklyHotTake item={weekly.data} onOpenProfile={() => onOpenProfile(weekly.data!)} />
        )}
      </HighlightFrame>

      <HighlightFrame icon={<Crown className="h-4 w-4" />} label="O nº 1 da comunidade" tone="gold">
        {champion.isPending ? (
          <HighlightSkeleton />
        ) : champion.isError ? (
          <Quiet text="O campeão não carregou agora." />
        ) : !champion.data ? (
          <Quiet text="Ninguém montou um Top 10 ainda. O trono está vago!" />
        ) : (
          <div className="flex gap-4">
            <div className="relative shrink-0">
              <CoverImage
                src={champion.data.image}
                alt={`Capa de ${champion.data.title}`}
                className="h-32 w-24 rounded-lg ring-2 ring-gold shadow-gold"
              />
              <span className="absolute -left-2 -top-2 grid h-8 w-8 place-items-center rounded-full bg-gold font-hud text-sm font-black text-background shadow-gold">
                #1
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="line-clamp-2 font-display text-lg leading-tight text-gold">
                {champion.data.title}
              </h3>
              <p className="mt-0.5 font-hud text-[10px] uppercase text-muted-foreground">
                {champion.data.genre}
              </p>
              <p className="mt-3 text-sm">
                1º lugar em{" "}
                <strong className="font-hud text-gold">{champion.data.firstPlaceCount}</strong>{" "}
                {champion.data.firstPlaceCount === 1 ? "Top 10" : "Top 10s"}
              </p>
              <p className="text-xs text-muted-foreground">
                {champion.data.playerCount === 1
                  ? "de 1 pessoa"
                  : `de ${champion.data.playerCount} pessoas diferentes`}
              </p>
            </div>
          </div>
        )}
      </HighlightFrame>
    </section>
  );
}

function WeeklyHotTake({ item, onOpenProfile }: { item: FeedItem; onOpenProfile: () => void }) {
  const percent = disagreePercent(item.counts);
  return (
    <div className="flex gap-4">
      <CoverImage
        src={item.anime.image}
        alt={`Capa de ${item.anime.title}`}
        className="h-32 w-24 shrink-0 rounded-lg ring-2 ring-neon-pink/70"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex items-start gap-2">
          <h3 className="line-clamp-2 flex-1 font-display text-lg leading-tight">
            {item.anime.title}
          </h3>
          <RatingSeal rating={item.rating} size="sm" />
        </div>
        <button
          type="button"
          onClick={onOpenProfile}
          className="group flex w-fit items-center gap-1.5 rounded text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label={`Ver perfil de ${item.username}`}
        >
          <UserAvatar name={item.username} url={item.avatarUrl} className="h-5 w-5 text-[8px]" />
          <span className="truncate font-bold group-hover:text-highlight">{item.username}</span>
        </button>
        <Badge variant="outline" className={cn("w-fit text-[10px]", TAG_STYLES[item.tag])}>
          {item.tag}
        </Badge>
        {item.comment && (
          <p className="line-clamp-2 text-xs italic text-muted-foreground">"{item.comment}"</p>
        )}
        <p className="mt-auto text-sm text-tag-overrated">
          <ThumbsDown className="mr-1 inline h-3.5 w-3.5 align-[-2px]" aria-hidden />
          <strong className="font-hud">{item.counts.disagree}</strong>{" "}
          {item.counts.disagree === 1 ? "pessoa discorda" : "pessoas discordam"} ·{" "}
          <span className="font-hud">{percent}%</span> dos votos
        </p>
      </div>
    </div>
  );
}

function HighlightFrame({
  icon,
  label,
  tone,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  tone: "pink" | "gold";
  children: React.ReactNode;
}) {
  return (
    <article
      className={cn(
        "glass-strong relative overflow-hidden rounded-2xl border p-4 scanlines",
        tone === "gold" ? "border-gold/50 shadow-gold" : "border-neon-pink/50 shadow-neon",
      )}
    >
      <p
        className={cn(
          "mb-3 flex items-center gap-1.5 font-hud text-[10px] font-bold uppercase tracking-widest",
          tone === "gold" ? "text-gold" : "text-neon-pink",
        )}
      >
        {icon} {label}
      </p>
      {children}
    </article>
  );
}

function Quiet({ text }: { text: string }) {
  return <p className="py-8 text-center text-sm text-muted-foreground">{text}</p>;
}

function HighlightSkeleton() {
  return (
    <div className="flex gap-4" aria-hidden>
      <div className="skeleton-shimmer h-32 w-24 rounded-lg" />
      <div className="flex-1 space-y-2 py-1">
        <div className="skeleton-shimmer h-5 w-3/4 rounded" />
        <div className="skeleton-shimmer h-3 w-1/3 rounded" />
        <div className="skeleton-shimmer h-3 w-1/2 rounded" />
      </div>
    </div>
  );
}
