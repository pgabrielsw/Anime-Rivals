import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { COMMENT_MAX, OPINION_TAGS, RATINGS } from "@/lib/hot-takes";

type Props = {
  animeTitle: string;
  rating: string;
  tag: string;
  comment: string;
  onRating: (v: string) => void;
  onTag: (v: string) => void;
  onComment: (v: string) => void;
};

/** Rating + opinion + comment inputs shared by the anime card and the quick-edit dialog. */
export function HotTakeFields({
  animeTitle,
  rating,
  tag,
  comment,
  onRating,
  onTag,
  onComment,
}: Props) {
  return (
    <>
      <div className="grid grid-cols-[92px_1fr] gap-2">
        <Select value={rating} onValueChange={(v) => v && onRating(v)}>
          <SelectTrigger aria-label={`Nota para ${animeTitle}`} className="glass font-hud">
            <SelectValue placeholder="Nota" />
          </SelectTrigger>
          <SelectContent className="glass-strong">
            {RATINGS.map((r) => (
              <SelectItem key={r} value={String(r)} className="font-hud">
                {r} / 10
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={tag} onValueChange={(v) => v && onTag(v)}>
          <SelectTrigger aria-label={`Opinião sobre ${animeTitle}`} className="glass">
            <SelectValue placeholder="Sua opinião" />
          </SelectTrigger>
          <SelectContent className="glass-strong">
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
          onChange={(e) => onComment(e.target.value.slice(0, COMMENT_MAX))}
          placeholder="Seu hot take em uma frase..."
          aria-label={`Comentário sobre ${animeTitle}`}
          maxLength={COMMENT_MAX}
          className="glass"
        />
        <p className="mt-1 text-right font-hud text-[10px] text-muted-foreground tabular-nums">
          {comment.length}/{COMMENT_MAX}
        </p>
      </div>
    </>
  );
}
