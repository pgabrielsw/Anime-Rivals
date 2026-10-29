import { useEffect, useState, type FormEvent } from "react";
import { Check, Flame } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Anime } from "@/data/animes";
import {
  COMMENT_MAX,
  OPINION_TAGS,
  RATINGS,
  TAG_STYLES,
  isValidTag,
  type HotTake,
  type OpinionTag,
} from "@/lib/hot-takes";
import { cn } from "@/lib/utils";

type Props = {
  anime: Anime;
  saved?: HotTake | undefined;
  onSave: (take: Omit<HotTake, "updatedAt">) => void;
};

export function HotTakeCard({ anime, saved, onSave }: Props) {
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
    <Card className="group flex flex-col overflow-hidden border-2 border-border bg-card transition-all hover:border-primary/60">
      <div className="relative aspect-[16/10] overflow-hidden">
        <img
          src={anime.image}
          alt={`Capa de ${anime.title}`}
          loading="lazy"
          className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-cover-fade" aria-hidden />
        {saved && (
          <div className="absolute right-3 top-3 flex h-12 w-12 flex-col items-center justify-center rounded-full border-2 border-foreground bg-highlight font-display leading-none text-highlight-foreground shadow-ink">
            <span className="text-lg">{saved.rating}</span>
          </div>
        )}
        <div className="absolute inset-x-0 bottom-0 p-4">
          <Badge variant="outline" className="mb-1 border-highlight/60 bg-background/70 text-highlight">
            {anime.genre}
          </Badge>
          <h3 className="font-display text-lg leading-tight">{anime.title}</h3>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-1 flex-col gap-3 p-4">
        <div className="grid grid-cols-[88px_1fr] gap-2">
          <Select value={rating} onValueChange={(v) => v && setRating(v)}>
            <SelectTrigger aria-label={`Nota para ${anime.title}`}>
              <SelectValue placeholder="Nota" />
            </SelectTrigger>
            <SelectContent>
              {RATINGS.map((r) => (
                <SelectItem key={r} value={String(r)}>
                  {r} / 10
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={tag} onValueChange={(v) => v && setTag(v)}>
            <SelectTrigger aria-label={`Opinião sobre ${anime.title}`}>
              <SelectValue placeholder="Sua opinião" />
            </SelectTrigger>
            <SelectContent>
              {OPINION_TAGS.map((t) => (
                <SelectItem key={t} value={t}>
                  {t}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <Input
            value={comment}
            onChange={(e) => setComment(e.target.value.slice(0, COMMENT_MAX))}
            placeholder="Seu hot take em uma frase..."
            aria-label={`Comentário sobre ${anime.title}`}
            maxLength={COMMENT_MAX}
          />
          <p className="mt-1 text-right text-xs text-muted-foreground tabular-nums">
            {comment.length}/{COMMENT_MAX}
          </p>
        </div>

        <div className="mt-auto flex items-center justify-between gap-2">
          {saved ? (
            <Badge variant="outline" className={cn("truncate", TAG_STYLES[saved.tag])}>
              {saved.tag}
            </Badge>
          ) : (
            <span className="text-xs text-muted-foreground">Ainda sem opinião</span>
          )}
          <Button type="submit" variant={saved && !dirty ? "outline" : "hot"} size="sm" disabled={!canSave || !dirty}>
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
    </Card>
  );
}
