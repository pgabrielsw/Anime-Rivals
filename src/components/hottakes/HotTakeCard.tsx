import { useEffect, useState, type FormEvent } from "react";
import { Check, Flame, ImageDown } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Anime } from "@/data/animes";
import {
  TAG_STYLES,
  isValidTag,
  type HotTake,
  type OpinionTag,
} from "@/lib/hot-takes";
import { cn } from "@/lib/utils";
import { HotTakeFields } from "./HotTakeFields";

type Props = {
  anime: Anime;
  saved?: HotTake | undefined;
  onSave: (take: Omit<HotTake, "updatedAt">) => void;
  onShare: (animeId: string) => void;
};

export function RatingSeal({ rating, size = "md" }: { rating?: number | undefined; size?: "sm" | "md" }) {
  const top = rating !== undefined && rating >= 9;
  return (
    <div
      className={cn(
        "rating-seal shrink-0 font-hud font-black",
        rating === undefined ? "rating-seal-empty" : top && "rating-seal-gold",
        size === "md" ? "h-14 w-14" : "h-10 w-10",
      )}
      aria-label={rating === undefined ? "Sem nota" : `Nota ${rating} de 10`}
    >
      <span className="flex flex-col items-center leading-none">
        <span
          className={cn(
            size === "md" ? "text-lg" : "text-sm",
            rating === undefined ? "text-muted-foreground" : top ? "glow-text-gold" : "glow-text-cyan",
          )}
        >
          {rating ?? "?"}
        </span>
        {size === "md" && <span className="mt-0.5 text-[8px] text-muted-foreground">/10</span>}
      </span>
    </div>
  );
}

export function HotTakeCard({ anime, saved, onSave, onShare }: Props) {
  const [rating, setRating] = useState<string>(saved ? String(saved.rating) : "");
  const [tag, setTag] = useState<string>(saved?.tag ?? "");
  const [comment, setComment] = useState(saved?.comment ?? "");

  // Keep the form in sync when a take is loaded from storage or removed.
  useEffect(() => {
    setRating(saved ? String(saved.rating) : "");
    setTag(saved?.tag ?? "");
    setComment(saved?.comment ?? "");
  }, [saved]);

  const canSave = rating !== "" && isValidTag(tag);
  const dirty =
    !saved ||
    String(saved.rating) !== rating ||
    saved.tag !== tag ||
    saved.comment !== comment.trim();

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!canSave) return;
    onSave({
      animeId: anime.id,
      rating: Number(rating),
      tag: tag as OpinionTag,
      comment: comment.trim(),
    });
  };

  return (
    <article className="glass group flex flex-col overflow-hidden rounded-2xl transition-all duration-300 hover:-translate-y-1 hover:border-primary/60 hover:shadow-neon">
      <div className="relative aspect-[16/10] overflow-hidden">
        <img
          src={anime.image}
          alt={`Capa de ${anime.title}`}
          loading="lazy"
          className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-cover-fade" aria-hidden />
        <div className="absolute right-3 top-3">
          <RatingSeal rating={saved?.rating} />
        </div>
        <div className="absolute inset-x-0 bottom-0 p-4">
          <Badge variant="outline" className="mb-1.5 border-highlight/60 bg-background/60 text-highlight">
            {anime.genre}
          </Badge>
          <h3 className="font-display text-lg leading-tight">{anime.title}</h3>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-1 flex-col gap-3 p-4">
        <HotTakeFields
          animeTitle={anime.title}
          rating={rating}
          tag={tag}
          comment={comment}
          onRating={setRating}
          onTag={setTag}
          onComment={setComment}
        />

        <div className="mt-auto flex items-center justify-between gap-2">
          {saved ? (
            <div className="flex min-w-0 items-center gap-1.5">
              <Badge variant="outline" className={cn("truncate", TAG_STYLES[saved.tag])}>
                {saved.tag}
              </Badge>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-7 w-7 shrink-0 text-muted-foreground hover:text-highlight"
                onClick={() => onShare(anime.id)}
                aria-label={`Gerar card de hot take de ${anime.title}`}
                title="Gerar Card de Hot Take"
              >
                <ImageDown />
              </Button>
            </div>
          ) : (
            <span className="text-xs text-muted-foreground">Ainda sem opinião</span>
          )}
          <Button
            type="submit"
            variant={saved && !dirty ? "neon" : "hot"}
            size="sm"
            disabled={!canSave || !dirty}
          >
            {saved && !dirty ? (
              <>
                <Check /> Salvo
              </>
            ) : (
              <>
                <Flame /> {saved ? "Atualizar" : "Soltar o Take"}
              </>
            )}
          </Button>
        </div>
      </form>
    </article>
  );
}
