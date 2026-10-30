import { useEffect, useState, type FormEvent } from "react";
import { ImageDown, Save, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Anime } from "@/data/animes";
import { isValidTag, type HotTake, type OpinionTag } from "@/lib/hot-takes";
import { HotTakeFields } from "./HotTakeFields";
import { RatingSeal } from "./HotTakeCard";

type Props = {
  anime: Anime | null;
  take: HotTake | null;
  onOpenChange: (open: boolean) => void;
  onSave: (take: Omit<HotTake, "updatedAt">) => void;
  onDelete: (animeId: string) => void;
  onShare: (animeId: string) => void;
};

export function HotTakeEditDialog({ anime, take, onOpenChange, onSave, onDelete, onShare }: Props) {
  const [rating, setRating] = useState("");
  const [tag, setTag] = useState("");
  const [comment, setComment] = useState("");

  useEffect(() => {
    if (!take) return;
    setRating(String(take.rating));
    setTag(take.tag);
    setComment(take.comment);
  }, [take]);

  const open = Boolean(anime && take);
  const canSave = rating !== "" && isValidTag(tag);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!anime || !canSave) return;
    onSave({ animeId: anime.id, rating: Number(rating), tag: tag as OpinionTag, comment: comment.trim() });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass-strong shadow-neon sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl uppercase">
            Editar <span className="text-neon">Hot Take</span>
          </DialogTitle>
          <DialogDescription>Mude a nota, a opinião ou o comentário.</DialogDescription>
        </DialogHeader>

        {anime && (
          <form onSubmit={handleSubmit} className="flex flex-col gap-3">
            <div className="glass flex items-center gap-3 rounded-xl p-2.5">
              <img src={anime.image} alt="" className="h-16 w-11 rounded-md object-cover" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold">{anime.title}</p>
                <p className="text-xs text-muted-foreground">
                  {anime.genre} · {anime.year}
                </p>
              </div>
              <RatingSeal rating={rating ? Number(rating) : undefined} size="sm" />
            </div>

            <HotTakeFields
              animeTitle={anime.title}
              rating={rating}
              tag={tag}
              comment={comment}
              onRating={setRating}
              onTag={setTag}
              onComment={setComment}
            />

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-muted-foreground hover:bg-destructive/15 hover:text-destructive"
                  onClick={() => {
                    onDelete(anime.id);
                    onOpenChange(false);
                  }}
                >
                  <Trash2 /> Excluir
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-muted-foreground hover:text-highlight"
                  onClick={() => {
                    onOpenChange(false);
                    onShare(anime.id);
                  }}
                >
                  <ImageDown /> Gerar card
                </Button>
              </div>
              <Button type="submit" variant="hot" size="sm" disabled={!canSave}>
                <Save /> Salvar alterações
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
