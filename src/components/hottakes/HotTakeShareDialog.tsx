import { Copy, Download, Loader2, RefreshCw } from "lucide-react";
import { toast } from "sonner";

import { CaptureStage, useCapturedImage } from "@/components/share/CaptureStage";
import { HotTakeShareCard } from "@/components/share/ShareCards";
import { SignatureInput } from "@/components/share/SignatureInput";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Anime } from "@/data/animes";
import { useSignature } from "@/hooks/use-signature";
import { copyText, deliverFile } from "@/lib/export-image";
import type { HotTake } from "@/lib/hot-takes";
import { playClick } from "@/lib/sfx";
import { fileSlug, formatHotTakeText } from "@/lib/share";

type Props = {
  anime: Anime | null;
  take: HotTake | null;
  onOpenChange: (open: boolean) => void;
};

export function HotTakeShareDialog({ anime, take, onOpenChange }: Props) {
  const [signature, setSignature] = useSignature();
  const open = Boolean(anime && take);
  const key = take ? `${take.animeId}:${take.updatedAt}:${signature}` : "";
  const image = useCapturedImage(open, key);

  const handleDownload = () => {
    if (!image.blob || !anime) return;
    playClick();
    void deliverFile(image.blob, `hot-take-${fileSlug(anime.title)}.png`);
    toast.success("Imagem pronta", { description: anime.title });
  };

  const handleCopy = async () => {
    if (!anime || !take) return;
    const ok = await copyText(formatHotTakeText(anime, take, signature));
    playClick();
    if (ok) toast.success("Copiado — é só colar onde quiser.");
    else toast.error("Não deu para copiar. Tente de novo.");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass-strong max-h-[92vh] overflow-y-auto shadow-neon sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl uppercase">
            Compartilhe sua <span className="text-neon">opinião</span>
          </DialogTitle>
          <DialogDescription>{anime?.title}</DialogDescription>
        </DialogHeader>

        <div className="glow-frame mx-auto w-full max-w-[300px] rounded-xl">
          <div className="relative aspect-[4/5] overflow-hidden rounded-[calc(0.75rem-2px)] bg-popover">
            {image.url ? (
              <img
                key={image.url}
                src={image.url}
                alt={`Prévia do card de ${anime?.title ?? ""}`}
                className="animate-rise-in h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-2 text-sm text-muted-foreground">
                {image.error ? (
                  <>
                    <p>A imagem não saiu dessa vez.</p>
                    <Button variant="neon" size="sm" onClick={image.retry}>
                      <RefreshCw /> Tentar de novo
                    </Button>
                  </>
                ) : (
                  <>
                    <Loader2 className="h-6 w-6 animate-spin text-highlight" />
                    Preparando a imagem…
                  </>
                )}
              </div>
            )}
            {image.busy && image.url && (
              <div className="absolute right-2 top-2 rounded-full bg-background/80 p-1.5">
                <Loader2 className="h-4 w-4 animate-spin text-highlight" />
              </div>
            )}
          </div>
        </div>

        <SignatureInput value={signature} onChange={setSignature} />

        <div className="grid gap-2 sm:grid-cols-2">
          <Button variant="hot" onClick={handleDownload} disabled={!image.blob || image.busy}>
            {image.busy ? <Loader2 className="animate-spin" /> : <Download />} Baixar imagem
          </Button>
          <Button variant="neon" onClick={handleCopy}>
            <Copy /> Copiar como texto
          </Button>
        </div>

        {anime && take && (
          <CaptureStage nodeRef={image.nodeRef}>
            <HotTakeShareCard anime={anime} take={take} signature={signature} />
          </CaptureStage>
        )}
      </DialogContent>
    </Dialog>
  );
}
