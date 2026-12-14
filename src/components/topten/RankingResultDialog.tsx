import { Copy, Crown, ImageDown, Loader2, RefreshCw, RotateCcw } from "lucide-react";
import { toast } from "sonner";

import { CoverImage } from "@/components/CoverImage";
import { RoundSaveStatus, type SaveState } from "@/components/blind/RoundSaveStatus";
import { CaptureStage, useCapturedImage } from "@/components/share/CaptureStage";
import { RankingShareCard } from "@/components/share/ShareCards";
import { SignatureInput } from "@/components/share/SignatureInput";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { animeMeta } from "@/data/animes";
import { useSignature } from "@/hooks/use-signature";
import { isRoundComplete, type RankingMode, type Slots } from "@/lib/blind-ranking";
import { copyText, deliverFile } from "@/lib/export-image";
import { playClick } from "@/lib/sfx";
import { formatRankingText } from "@/lib/share";
import { cn } from "@/lib/utils";
import { rankGlow } from "./rank-glow";

const COPY: Record<RankingMode, { description: string; again: string }> = {
  manual: {
    description: "Do seu jeito, na ordem que você escolheu.",
    again: "Montar outro Top 10",
  },
  surpresa: {
    description: "Montado no modo surpresa, sem volta. Orgulho ou arrependimento?",
    again: "Jogar de novo",
  },
};

/** Finished Top 10: champion, full list, save status, image export and text copy. */
export function RankingResultDialog({
  open,
  onOpenChange,
  slots,
  mode,
  saveState,
  onRetrySave,
  onPlayAgain,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  slots: Slots;
  mode: RankingMode;
  saveState: SaveState;
  onRetrySave: () => void;
  onPlayAgain: () => void;
}) {
  const [signature, setSignature] = useSignature();
  const complete = isRoundComplete(slots);
  const key = `${mode}|${slots.map((a) => a?.id ?? "-").join(",")}|${signature}`;
  const image = useCapturedImage(open && complete, key);
  const champion = slots[0];

  const handleExport = () => {
    if (!image.blob) return;
    playClick();
    void deliverFile(image.blob, "meu-top-10-anime-rivals.png");
    toast.success("Imagem pronta", { description: "Seu Top 10 está salvo como imagem." });
  };

  const handleCopy = async () => {
    const ok = await copyText(formatRankingText(slots, signature, mode));
    playClick();
    if (ok) toast.success("Top 10 copiado — é só colar onde quiser.");
    else toast.error("Não deu para copiar. Tente de novo.");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass-strong max-h-[92vh] overflow-y-auto shadow-neon-strong sm:max-w-lg">
        <DialogHeader className="items-center text-center sm:text-center">
          <p className="font-hud text-[10px] font-bold uppercase tracking-[0.4em] glow-text-cyan">
            Top 10 completo · 10/10
          </p>
          <DialogTitle className="font-display text-3xl uppercase">
            Seu <span className="text-gold">Top 10</span>
          </DialogTitle>
          <DialogDescription>{COPY[mode].description}</DialogDescription>
        </DialogHeader>

        {champion && (
          <div className="animate-champion mt-5 flex flex-col items-center gap-3 text-center">
            <div className="relative">
              <Crown className="absolute -top-7 left-1/2 h-9 w-9 -translate-x-1/2 animate-float-soft text-gold drop-shadow-[0_0_12px_var(--gold)]" />
              <div className="rounded-2xl bg-gold p-[3px] shadow-gold">
                <CoverImage
                  src={champion.image}
                  alt={`Capa de ${champion.title}`}
                  className="h-44 w-32 rounded-[calc(1rem-3px)] sm:h-52 sm:w-36"
                />
              </div>
            </div>
            <div>
              <p className="font-hud text-[10px] uppercase tracking-[0.35em] text-gold">
                Seu número 1
              </p>
              <p className="font-display text-2xl leading-tight">{champion.title}</p>
              <p className="text-xs text-muted-foreground">{animeMeta(champion)}</p>
            </div>
          </div>
        )}

        <ol className="grid gap-1.5 sm:grid-cols-2">
          {slots.map((anime, index) =>
            anime && index > 0 ? (
              <li
                key={anime.id}
                style={{ animationDelay: `${300 + index * 60}ms` }}
                className="glass animate-rise-in flex items-center gap-2.5 rounded-lg p-1.5"
              >
                <span
                  className={cn(
                    "w-8 text-center font-hud text-base font-black",
                    rankGlow(index + 1, true),
                  )}
                >
                  {(index + 1).toString().padStart(2, "0")}
                </span>
                <CoverImage src={anime.image} alt="" className="h-10 w-7 shrink-0 rounded" />
                <span className="min-w-0 flex-1 truncate text-sm font-bold">{anime.title}</span>
              </li>
            ) : null,
          )}
        </ol>

        <RoundSaveStatus
          state={saveState}
          onRetry={onRetrySave}
          onOpenProfile={() => onOpenChange(false)}
        />

        <SignatureInput value={signature} onChange={setSignature} />

        <div className="grid gap-2 sm:grid-cols-2">
          {image.error ? (
            <Button
              variant="neon"
              onClick={image.retry}
              className="h-auto min-h-9 whitespace-normal py-2"
            >
              <RefreshCw /> Gerar imagem de novo
            </Button>
          ) : (
            <Button
              variant="neon"
              onClick={handleExport}
              disabled={!image.blob || image.busy}
              className="h-auto min-h-9 whitespace-normal py-2"
            >
              {image.busy || !image.blob ? <Loader2 className="animate-spin" /> : <ImageDown />}
              Baixar imagem
            </Button>
          )}
          <Button
            variant="neon"
            onClick={() => void handleCopy()}
            className="h-auto min-h-9 whitespace-normal py-2"
          >
            <Copy /> Copiar como texto
          </Button>
        </div>
        <Button variant="hot" className="w-full" onClick={onPlayAgain}>
          <RotateCcw /> {COPY[mode].again}
        </Button>

        {open && complete && (
          <CaptureStage nodeRef={image.nodeRef}>
            <RankingShareCard slots={slots} signature={signature} mode={mode} />
          </CaptureStage>
        )}
      </DialogContent>
    </Dialog>
  );
}
