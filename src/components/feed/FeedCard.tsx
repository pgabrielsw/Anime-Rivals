import { ThumbsDown, ThumbsUp } from "lucide-react";

import { CoverImage } from "@/components/CoverImage";
import { UserAvatar } from "@/components/auth/UserAvatar";
import { RatingSeal } from "@/components/hottakes/RatingSeal";
import { Badge } from "@/components/ui/badge";
import { agreePercent, type FeedItem, type ReactionType } from "@/lib/feed";
import { TAG_STYLES } from "@/lib/hot-takes";
import { cn } from "@/lib/utils";

const absoluteFmt = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

const shortDateFmt = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short" });

/** "agora mesmo", "há 5 min", "há 3 h", "ontem", "há 4 dias", then "12 de dez.". */
export function postedAt(ms: number, now = Date.now()) {
  const minutes = Math.floor((now - ms) / 60_000);
  if (minutes < 1) return "agora mesmo";
  if (minutes < 60) return `há ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `há ${hours} h`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "ontem";
  if (days < 7) return `há ${days} dias`;
  const date = new Date(ms);
  return new Date(now).getFullYear() === date.getFullYear()
    ? shortDateFmt.format(date)
    : absoluteFmt.format(date);
}

type Props = {
  item: FeedItem;
  myReaction: ReactionType | null;
  isOwn: boolean;
  pending: boolean;
  onReact: (type: ReactionType) => void;
  onOpenProfile: () => void;
};

/** One community opinion: author, anime, rating, tag, comment and reactions. */
export function FeedCard({ item, myReaction, isOwn, pending, onReact, onOpenProfile }: Props) {
  const percent = agreePercent(item.counts);
  return (
    <article className="glass animate-rise-in flex flex-col gap-3 rounded-2xl p-4 transition-all duration-300 hover:border-primary/50 hover:shadow-neon">
      <header className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenProfile}
          className="group flex min-w-0 flex-1 items-center gap-2.5 rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label={`Ver perfil de ${item.username}`}
        >
          <UserAvatar name={item.username} url={item.avatarUrl} className="h-10 w-10" />
          <span className="min-w-0">
            <span className="block truncate font-bold transition-colors group-hover:text-highlight">
              {item.username}
              {isOwn && (
                <span className="ml-1.5 font-hud text-[9px] uppercase text-muted-foreground">
                  (você)
                </span>
              )}
            </span>
            <time
              dateTime={new Date(item.createdAt).toISOString()}
              title={absoluteFmt.format(new Date(item.createdAt))}
              className="block text-xs text-muted-foreground"
            >
              {postedAt(item.createdAt)}
            </time>
          </span>
        </button>
        <RatingSeal rating={item.rating} />
      </header>

      <div className="flex gap-3">
        <CoverImage
          src={item.anime.image}
          alt={`Capa de ${item.anime.title}`}
          lazy
          className="h-28 w-20 shrink-0 rounded-lg"
        />
        <div className="min-w-0 flex-1">
          <h3 className="line-clamp-2 font-display text-base leading-tight">{item.anime.title}</h3>
          <p className="mt-0.5 font-hud text-[10px] uppercase text-muted-foreground">
            {item.anime.genre}
            {item.anime.year ? ` · ${item.anime.year}` : ""}
          </p>
          <Badge variant="outline" className={cn("mt-2 text-[10px]", TAG_STYLES[item.tag])}>
            {item.tag}
          </Badge>
        </div>
      </div>

      {item.comment && (
        <blockquote className="rounded-lg border-l-2 border-neon-pink bg-background/40 px-3 py-2 text-sm italic">
          "{item.comment}"
        </blockquote>
      )}

      <div className="mt-auto flex flex-col gap-2">
        <div
          className="h-1 overflow-hidden rounded-full bg-tag-overrated/30"
          role="img"
          aria-label={
            percent === null ? "Ninguém reagiu ainda" : `${percent}% concordam com essa opinião`
          }
        >
          <div
            className={cn(
              "h-full rounded-full bg-tag-acclaim transition-all duration-500",
              percent === null && "bg-transparent",
            )}
            style={{ width: `${percent ?? 0}%` }}
          />
        </div>
        {isOwn ? (
          <p className="rounded-lg border border-glass-border px-3 py-2 text-center text-xs text-muted-foreground">
            {item.counts.agree + item.counts.disagree === 0 ? (
              "Essa é sua — agora é ver o que outros fãs acham."
            ) : (
              <>
                <span className="text-tag-acclaim">{item.counts.agree}</span>{" "}
                {item.counts.agree === 1 ? "concorda" : "concordam"} ·{" "}
                <span className="text-tag-overrated">{item.counts.disagree}</span>{" "}
                {item.counts.disagree === 1 ? "discorda" : "discordam"}
              </>
            )}
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <ReactionButton
              kind="agree"
              count={item.counts.agree}
              active={myReaction === "agree"}
              disabled={isOwn || pending}
              onClick={() => onReact("agree")}
            />
            <ReactionButton
              kind="disagree"
              count={item.counts.disagree}
              active={myReaction === "disagree"}
              disabled={isOwn || pending}
              onClick={() => onReact("disagree")}
            />
          </div>
        )}
      </div>
    </article>
  );
}

function ReactionButton({
  kind,
  count,
  active,
  disabled,
  onClick,
}: {
  kind: ReactionType;
  count: number;
  active: boolean;
  disabled: boolean;
  onClick: () => void;
}) {
  const agree = kind === "agree";
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={active}
      className={cn(
        "flex items-center justify-center gap-1.5 rounded-lg border px-2 py-2 text-xs font-bold transition-all duration-200 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100",
        agree
          ? "border-tag-acclaim/40 text-tag-acclaim hover:enabled:bg-tag-acclaim/15"
          : "border-tag-overrated/40 text-tag-overrated hover:enabled:bg-tag-overrated/15",
        active &&
          (agree
            ? "tag-glow border-tag-acclaim bg-tag-acclaim/20"
            : "tag-glow border-tag-overrated bg-tag-overrated/20"),
      )}
    >
      {agree ? (
        <ThumbsUp className="h-3.5 w-3.5" aria-hidden />
      ) : (
        <ThumbsDown className="h-3.5 w-3.5" aria-hidden />
      )}
      {agree ? "Concordo" : "Discordo"}
      <span className="font-hud tabular-nums">{count}</span>
    </button>
  );
}

export function FeedCardSkeleton() {
  return (
    <div className="glass flex flex-col gap-3 rounded-2xl p-4" aria-hidden>
      <div className="flex items-center gap-3">
        <div className="skeleton-shimmer h-10 w-10 rounded-full" />
        <div className="flex-1 space-y-1.5">
          <div className="skeleton-shimmer h-4 w-1/2 rounded" />
          <div className="skeleton-shimmer h-3 w-1/4 rounded" />
        </div>
      </div>
      <div className="flex gap-3">
        <div className="skeleton-shimmer h-28 w-20 rounded-lg" />
        <div className="flex-1 space-y-2">
          <div className="skeleton-shimmer h-4 w-3/4 rounded" />
          <div className="skeleton-shimmer h-5 w-24 rounded-full" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div className="skeleton-shimmer h-9 rounded-lg" />
        <div className="skeleton-shimmer h-9 rounded-lg" />
      </div>
    </div>
  );
}
