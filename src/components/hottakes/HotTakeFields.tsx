import { Input } from "@/components/ui/input";
import { COMMENT_MAX, OPINION_TAGS, RATINGS, TAG_STYLES } from "@/lib/hot-takes";
import { cn } from "@/lib/utils";

type Props = {
  animeTitle: string;
  rating: string;
  tag: string;
  comment: string;
  onRating: (v: string) => void;
  onTag: (v: string) => void;
  onComment: (v: string) => void;
};

/**
 * Rating + opinion + comment inputs. Rating and tag are one-tap buttons
 * (instead of dropdowns) so giving an opinion takes three taps, not six.
 */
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
      <div>
        <p id="hot-take-rating" className="mb-1.5 text-xs font-bold text-muted-foreground">
          Sua nota
        </p>
        <div
          role="group"
          aria-label={`Sua nota para ${animeTitle}`}
          className="grid grid-cols-5 gap-1.5 sm:grid-cols-10 sm:gap-1"
        >
          {RATINGS.map((r) => {
            const active = rating === String(r);
            return (
              <button
                key={r}
                type="button"
                aria-pressed={active}
                aria-label={`${r} de 10`}
                onClick={() => onRating(String(r))}
                className={cn(
                  "h-9 rounded-lg border font-hud text-sm font-black tabular-nums transition-all duration-150 active:scale-95",
                  active
                    ? r >= 9
                      ? "border-gold bg-gold/20 text-gold shadow-gold"
                      : "border-highlight bg-highlight/15 text-highlight shadow-cyan"
                    : "border-glass-border bg-glass text-muted-foreground hover:border-primary/60 hover:text-foreground",
                )}
              >
                {r}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <p id="hot-take-tag" className="mb-1.5 text-xs font-bold text-muted-foreground">
          Em uma palavra, esse anime é…
        </p>
        <div role="group" aria-labelledby="hot-take-tag" className="flex flex-wrap gap-1.5">
          {OPINION_TAGS.map((t) => {
            const active = tag === t;
            return (
              <button
                key={t}
                type="button"
                aria-pressed={active}
                onClick={() => onTag(t)}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-xs font-semibold transition-all duration-150 active:scale-95",
                  active
                    ? TAG_STYLES[t]
                    : "border-glass-border text-muted-foreground hover:border-primary/60 hover:text-foreground",
                )}
              >
                {t}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <label
          htmlFor="hot-take-comment"
          className="mb-1.5 block text-xs font-bold text-muted-foreground"
        >
          Por quê? <span className="font-normal">(opcional)</span>
        </label>
        <Input
          id="hot-take-comment"
          value={comment}
          onChange={(e) => onComment(e.target.value.slice(0, COMMENT_MAX))}
          placeholder="Conte em uma frase o que você achou…"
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
