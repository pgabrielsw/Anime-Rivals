import { Flame, ImageDown, Pencil } from "lucide-react";

import { CoverImage } from "@/components/CoverImage";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Anime } from "@/data/animes";
import { TAG_STYLES, type HotTake } from "@/lib/hot-takes";
import { cn } from "@/lib/utils";
import { RatingSeal } from "./RatingSeal";

type Props = {
  anime: Anime;
  saved?: HotTake | undefined;
  onOpen: (anime: Anime) => void;
  onShare: (animeId: string) => void;
};

/** Search/popular result: click to rate it, or edit the opinion already given. */
export function HotTakeCard({ anime, saved, onOpen, onShare }: Props) {
  return (
    <article className="glass group animate-rise-in relative flex flex-col overflow-hidden rounded-2xl transition-all duration-300 hover:-translate-y-1 hover:border-primary/60 hover:shadow-neon">
      <button
        type="button"
        onClick={() => onOpen(anime)}
        className="relative aspect-[3/4] w-full overflow-hidden text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label={
          saved ? `Editar opinião sobre ${anime.title}` : `Dar opinião sobre ${anime.title}`
        }
      >
        <CoverImage
          src={anime.image}
          alt={`Capa de ${anime.title}`}
          lazy
          className="h-full w-full"
          imgClassName="object-top transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-cover-fade" aria-hidden />
        <div className="absolute right-2.5 top-2.5">
          <RatingSeal rating={saved?.rating} size="sm" />
        </div>
        <div className="absolute inset-x-0 bottom-0 p-3">
          <Badge
            variant="outline"
            className="mb-1.5 border-highlight/60 bg-background/60 text-[10px] text-highlight"
          >
            {anime.genre}
          </Badge>
          <h3 className="line-clamp-2 font-display text-base leading-tight">{anime.title}</h3>
          {anime.year && <p className="font-hud text-[10px] text-muted-foreground">{anime.year}</p>}
        </div>
      </button>

      <div className="flex items-center justify-between gap-2 p-2.5">
        {saved ? (
          <Badge
            variant="outline"
            className={cn("min-w-0 truncate text-[10px]", TAG_STYLES[saved.tag])}
          >
            {saved.tag}
          </Badge>
        ) : (
          <span className="text-xs text-muted-foreground">Sem opinião</span>
        )}
        <div className="flex shrink-0 items-center gap-1">
          {saved && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-muted-foreground hover:text-highlight"
              onClick={() => onShare(anime.id)}
              aria-label={`Gerar card de hot take de ${anime.title}`}
              title="Gerar Card de Hot Take"
            >
              <ImageDown />
            </Button>
          )}
          {saved ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-muted-foreground hover:text-highlight"
              onClick={() => onOpen(anime)}
              aria-label={`Editar opinião sobre ${anime.title}`}
              title="Editar opinião"
            >
              <Pencil />
            </Button>
          ) : (
            <Button
              type="button"
              variant="hot"
              size="sm"
              className="h-7 px-2.5 text-xs"
              onClick={() => onOpen(anime)}
            >
              <Flame /> Opinar
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}

export function HotTakeCardSkeleton() {
  return (
    <div className="glass overflow-hidden rounded-2xl" aria-hidden>
      <div className="skeleton-shimmer aspect-[3/4]" />
      <div className="flex items-center justify-between p-2.5">
        <div className="skeleton-shimmer h-4 w-20 rounded-full" />
        <div className="skeleton-shimmer h-7 w-16 rounded-md" />
      </div>
    </div>
  );
}
