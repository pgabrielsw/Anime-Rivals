import { useEffect, useState, type FormEvent } from "react";
import { Flame, ImageDown, Save, Trash2 } from "lucide-react";

import { CoverImage } from "@/components/CoverImage";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { animeMeta, type Anime } from "@/data/animes";
import { isValidTag, type HotTake, type OpinionTag } from "@/lib/hot-takes";
import { HotTakeFields } from "./HotTakeFields";
import { RatingSeal } from "./RatingSeal";

type Props = {
  /** Anime being rated; `take` is its saved opinion, if any (edit mode). */
  anime: Anime | null;
  take: HotTake | null;
  onOpenChange: (open: boolean) => void;
  onSave: (take: Omit<HotTake, "updatedAt">) => void;
  onDelete: (animeId: string) => void;
  onShare: (animeId: string) => void;
};

/** Create or edit an opinion: rating 1–10, opinion tag and short comment. */
export function HotTakeEditDialog({ anime, take, onOpenChange, onSave, onDelete, onShare }: Props) {
  const [rating, setRating] = useState("");
  const [tag, setTag] = useState("");
  const [comment, setComment] = useState("");

  useEffect(() => {
    if (!anime) return;
    setRating(take ? String(take.rating) : "");
    setTag(take?.tag ?? "");
    setComment(take?.comment ?? "");
  }, [anime, take]);

  const open = Boolean(anime);
  const editing = Boolean(take);
  const canSave = rating !== "" && isValidTag(tag);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!anime || !canSave) return;
    onSave({
      animeId: anime.id,
      anime,
      rating: Number(rating),
      tag: tag as OpinionTag,
      comment: comment.trim(),
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass-strong shadow-neon sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl uppercase">
            {editing ? "Editar" : "Sua"} <span className="text-neon">opinião</span>
          </DialogTitle>
          <DialogDescription>
            {editing
              ? "Mudou de ideia? Ajuste o que quiser."
              : "Dê uma nota, defina em uma palavra e, se quiser, diga por quê."}
          </DialogDescription>
        </DialogHeader>

        {anime && (
          <form onSubmit={handleSubmit} className="flex flex-col gap-3">
            <div className="glass flex items-center gap-3 rounded-xl p-2.5">
              <CoverImage src={anime.image} alt="" className="h-20 w-14 shrink-0 rounded-md" />
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 font-bold leading-tight">{anime.title}</p>
                <p className="text-xs text-muted-foreground">{animeMeta(anime)}</p>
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
              {editing ? (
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
                    <ImageDown /> Compartilhar
                  </Button>
                </div>
              ) : (
                <span className="text-xs text-muted-foreground">
                  {canSave ? "" : rating === "" ? "Falta a nota." : "Falta escolher a palavra."}
                </span>
              )}
              <Button type="submit" variant="hot" size="sm" disabled={!canSave}>
                {editing ? (
                  <>
                    <Save /> Salvar
                  </>
                ) : (
                  <>
                    <Flame /> Salvar opinião
                  </>
                )}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
