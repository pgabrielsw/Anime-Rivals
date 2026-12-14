import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  Copy,
  Crown,
  ImageDown,
  Loader2,
  Lock,
  RefreshCw,
  RotateCcw,
  Shuffle,
  SlidersHorizontal,
  Trophy,
} from "lucide-react";
import { toast } from "sonner";

import { ApiError, NeonSpinner } from "@/components/ApiStatus";
import { CoverImage } from "@/components/CoverImage";
import { CaptureStage, useCapturedImage } from "@/components/share/CaptureStage";
import { RankingShareCard } from "@/components/share/ShareCards";
import { SignatureInput } from "@/components/share/SignatureInput";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { animeMeta, type Anime } from "@/data/animes";
import {
  SLOT_COUNT,
  canStartRound,
  createEmptySlots,
  createRoundQueue,
  filledCount,
  isRoundComplete,
  placeAnime,
  type Slots,
} from "@/lib/blind-ranking";
import { useSignature } from "@/hooks/use-signature";
import { copyText, deliverFile, fireConfetti } from "@/lib/export-image";
import { JikanError, RANKING_FILTERS, jikan, type RankingFilterId } from "@/lib/jikan";
import { playClick, playLevelUp, playPop } from "@/lib/sfx";
import { formatRankingText } from "@/lib/share";
import { cn } from "@/lib/utils";
import { RoundSetup } from "./RoundSetup";
import { RoundSaveStatus, type SaveState } from "./RoundSaveStatus";
import { useAuth } from "@/hooks/use-auth";
import { cloudKeys, feedKeys, saveRanking } from "@/lib/cloud";
import { PENDING_RANKING_KEY, buildRankingData } from "@/lib/cloud-records";

function rankGlow(position: number, filled: boolean) {
  if (position === 1) return "glow-text-gold";
  if (!filled) return "glow-text-dim";
  if (position === 2) return "glow-text-cyan";
  if (position === 3) return "glow-text-pink";
  return "glow-text-purple";
}

type Phase = "setup" | "loading" | "error" | "playing";

export function BlindRanking() {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<RankingFilterId>("top");
  const [phase, setPhase] = useState<Phase>("setup");
  const [error, setError] = useState<unknown>(null);
  const [queue, setQueue] = useState<Anime[] | null>(null);
  const [slots, setSlots] = useState<Slots>(createEmptySlots);
  const [lastPlaced, setLastPlaced] = useState<number | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [signature, setSignature] = useSignature();
  const roundRef = useRef(0);
  const { user } = useAuth();
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [confirmRestart, setConfirmRestart] = useState(false);

  // Finished rounds go to the account's history; visitors keep the last one locally until they sign in.
  const recordRound = async (final: Slots) => {
    const data = buildRankingData(final, filter);
    if (!data) return;
    if (!user) {
      window.localStorage.setItem(PENDING_RANKING_KEY, JSON.stringify(data));
      setSaveState("guest");
      return;
    }
    setSaveState("saving");
    try {
      await saveRanking(data);
      setSaveState("saved");
      void queryClient.invalidateQueries({ queryKey: cloudKeys.rankings(user.id) });
      void queryClient.invalidateQueries({ queryKey: feedKeys.achievements(user.id) });
      void queryClient.invalidateQueries({ queryKey: feedKeys.champion });
    } catch {
      setSaveState("error");
    }
  };

  const resetBoard = () => {
    roundRef.current += 1;
    setSaveState("idle");
    setQueue(null);
    setSlots(createEmptySlots());
    setLastPlaced(null);
    setShowResult(false);
  };

  const backToSetup = () => {
    resetBoard();
    setPhase("setup");
  };

  const startRound = async () => {
    resetBoard();
    const round = roundRef.current;
    setPhase("loading");
    playClick();
    try {
      // Pools are cached per filter, so a new round with the same filter is instant.
      const pool = await queryClient.fetchQuery({
        queryKey: ["ranking-pool", filter],
        queryFn: ({ signal }) => jikan.rankingPool(filter, signal),
        staleTime: 30 * 60_000,
      });
      if (round !== roundRef.current) return;
      if (!canStartRound(pool)) throw new JikanError("request");
      setQueue(createRoundQueue(pool));
      setPhase("playing");
    } catch (err) {
      if (round !== roundRef.current) return;
      console.error(err);
      setError(err);
      setPhase("error");
    }
  };

  // Warm the browser cache so each HD cover shows up instantly when its turn comes.
  useEffect(() => {
    queue?.forEach((a) => {
      const img = new Image();
      img.src = a.image;
    });
  }, [queue]);

  const placed = filledCount(slots);
  const current = phase === "playing" && queue && placed < SLOT_COUNT ? queue[placed] : null;
  const complete = isRoundComplete(slots);
  const rankingKey = `${slots.map((a) => a?.id ?? "-").join(",")}|${signature}`;
  const image = useCapturedImage(showResult && complete, rankingKey);

  const handlePlace = (index: number) => {
    if (!current || slots[index]) return;
    const next = placeAnime(slots, index, current);
    setSlots(next);
    setLastPlaced(index);
    if (isRoundComplete(next)) {
      playLevelUp();
      void recordRound(next);
      setTimeout(() => {
        setShowResult(true);
        void fireConfetti();
      }, 450);
    } else {
      playPop(placed);
    }
  };

  const handleExport = () => {
    if (!image.blob) return;
    playClick();
    void deliverFile(image.blob, "meu-top-10-anime-rivals.png");
    toast.success("Imagem pronta 🏆", { description: "Seu Top 10 está salvo como imagem." });
  };

  const handleCopy = async () => {
    const ok = await copyText(formatRankingText(slots, signature));
    playClick();
    if (ok) toast.success("Top 10 copiado — é só colar onde quiser.");
    else toast.error("Não deu para copiar. Tente de novo.");
  };

  const champion = slots[0];

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,380px)_1fr] lg:gap-10">
      {/* Próximo anime */}
      <section aria-labelledby="next-anime" className="lg:sticky lg:top-6 lg:self-start">
        <div className="glass rounded-2xl p-5 sm:p-6">
          <div className="mb-5 flex items-center justify-between gap-2">
            <h2 id="next-anime" className="font-hud text-sm font-bold uppercase text-neon">
              {phase === "setup" ? "Monte a rodada" : complete ? "Rodada completa" : "Anime da vez"}
            </h2>
            {phase === "playing" ? (
              <Badge variant="outline" className="glass font-hud text-highlight">
                {Math.min(placed + 1, SLOT_COUNT)
                  .toString()
                  .padStart(2, "0")}{" "}
                / {SLOT_COUNT}
              </Badge>
            ) : phase !== "setup" ? (
              <Badge
                variant="outline"
                className="glass max-w-[60%] truncate text-[10px] text-muted-foreground"
              >
                {RANKING_FILTERS[filter].label}
              </Badge>
            ) : null}
          </div>

          {phase === "setup" ? (
            <RoundSetup value={filter} onChange={setFilter} onStart={() => void startRound()} />
          ) : phase === "loading" ? (
            <div className="flex flex-col items-center gap-5">
              <div
                className="skeleton-shimmer mx-auto aspect-[3/4] w-full max-w-[260px] rounded-2xl"
                aria-hidden
              />
              <NeonSpinner label="Sorteando os 10 animes…" />
            </div>
          ) : phase === "error" ? (
            <div className="flex flex-col gap-2">
              <ApiError error={error} onRetry={() => void startRound()} />
              <Button
                variant="ghost"
                size="sm"
                onClick={backToSetup}
                className="text-muted-foreground hover:text-highlight"
              >
                <SlidersHorizontal /> Trocar filtro
              </Button>
            </div>
          ) : current ? (
            <div key={current.id} className="animate-reveal">
              <div className="glow-frame mx-auto w-full max-w-[260px] rounded-2xl">
                <div className="relative aspect-[3/4] overflow-hidden rounded-[calc(1rem-2px)] bg-popover">
                  <span
                    className="shine-band animate-shine pointer-events-none absolute inset-y-0 left-0 z-10 w-1/3"
                    aria-hidden
                  />
                  <CoverImage
                    src={current.image}
                    alt={`Capa de ${current.title}`}
                    className="h-full w-full"
                  />
                  <div className="absolute inset-0 scanlines opacity-40" aria-hidden />
                  <div className="absolute inset-0 bg-cover-fade" aria-hidden />
                  <div className="absolute inset-x-0 bottom-0 p-4">
                    <Badge
                      variant="outline"
                      className="tag-glow mb-2 border-highlight/70 bg-background/60 text-highlight"
                    >
                      {current.genre}
                    </Badge>
                    <p className="font-display text-xl leading-tight">{current.title}</p>
                    {current.year && (
                      <p className="font-hud text-xs text-muted-foreground">{current.year}</p>
                    )}
                  </div>
                </div>
              </div>
              <p className="mt-5 text-center text-sm text-muted-foreground">
                Em que posição ele fica? Pense bem: não dá para mudar depois e você não sabe o que
                vem a seguir.
              </p>
            </div>
          ) : complete ? (
            <div className="flex flex-col items-center gap-4 py-10 text-center">
              <Trophy className="h-14 w-14 animate-float-soft text-gold drop-shadow-[0_0_14px_var(--gold)]" />
              <p className="font-display text-2xl text-gold">Top 10 fechado!</p>
              <div className="flex flex-wrap justify-center gap-3">
                <Button
                  variant="neon"
                  onClick={() => {
                    setShowResult(true);
                    void fireConfetti();
                  }}
                >
                  Ver meu Top 10
                </Button>
                <Button variant="hot" onClick={backToSetup}>
                  <RotateCcw /> Jogar de novo
                </Button>
              </div>
            </div>
          ) : null}

          {phase === "playing" && !complete && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => (placed > 0 ? setConfirmRestart(true) : backToSetup())}
              className="mt-4 w-full text-muted-foreground hover:text-highlight"
            >
              <Shuffle /> Recomeçar com outros animes
            </Button>
          )}
        </div>
      </section>

      {/* Slots */}
      <section aria-labelledby="slots-title">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
          <h2 id="slots-title" className="font-display text-2xl uppercase sm:text-3xl">
            Seu Top <span className="text-neon">10</span>
          </h2>
          <p className="font-hud text-xs uppercase text-muted-foreground">
            {placed} de {SLOT_COUNT} posições preenchidas
          </p>
        </div>

        <ol className="grid gap-3 sm:grid-cols-2 sm:gap-4">
          {slots.map((anime, index) => {
            const position = index + 1;
            const locked = anime !== null;
            const honor = position === 1;
            return (
              <li key={position} className={cn(honor && "sm:col-span-2")}>
                <button
                  type="button"
                  onClick={() => handlePlace(index)}
                  disabled={locked || !current}
                  aria-label={
                    locked
                      ? `${position}º lugar: ${anime.title}`
                      : current
                        ? `Colocar ${current.title} em ${position}º lugar`
                        : `${position}º lugar, vazio`
                  }
                  className={cn(
                    "arcade-slot group relative flex w-full items-center gap-3 overflow-hidden rounded-xl px-3 text-left sm:gap-4 sm:px-4",
                    honor ? "arcade-slot-gold h-24 sm:h-28" : "h-20",
                    !locked && "arcade-slot-open cursor-pointer",
                    locked && "cursor-default",
                    !locked && !current && "cursor-not-allowed opacity-70",
                    lastPlaced === index && "animate-slot-lock",
                  )}
                >
                  <span
                    className="pointer-events-none absolute inset-0 scanlines opacity-30"
                    aria-hidden
                  />
                  <span
                    className={cn(
                      "relative shrink-0 text-center font-hud font-black tabular-nums transition-transform duration-300 group-hover:scale-110",
                      honor ? "w-20 text-4xl sm:w-24 sm:text-5xl" : "w-12 text-3xl",
                      rankGlow(position, locked),
                      !locked && !honor && "group-hover:glow-text-cyan",
                    )}
                  >
                    {position.toString().padStart(2, "0")}
                  </span>

                  {anime ? (
                    <span
                      key={anime.id}
                      className="animate-slot-content relative flex min-w-0 flex-1 items-center gap-3"
                    >
                      <CoverImage
                        src={anime.image}
                        alt=""
                        className={cn(
                          "shrink-0 rounded-md",
                          honor
                            ? "h-20 w-14 ring-2 ring-gold"
                            : "h-14 w-10 ring-1 ring-glass-border",
                        )}
                      />
                      <span className="min-w-0 flex-1">
                        {honor && (
                          <span className="font-hud text-[10px] uppercase tracking-widest text-gold">
                            Lugar de honra
                          </span>
                        )}
                        <span className={cn("block truncate font-bold", honor && "text-lg")}>
                          {anime.title}
                        </span>
                        <span className="block text-xs text-muted-foreground">{anime.genre}</span>
                      </span>
                      {honor ? (
                        <Crown
                          className="h-6 w-6 shrink-0 text-gold drop-shadow-[0_0_8px_var(--gold)]"
                          aria-hidden
                        />
                      ) : (
                        <Lock className="h-4 w-4 shrink-0 text-highlight/70" aria-hidden />
                      )}
                    </span>
                  ) : (
                    <span className="relative flex flex-1 items-center justify-between gap-2">
                      <span className="flex flex-col">
                        {honor && (
                          <span className="flex items-center gap-1.5 font-hud text-xs uppercase tracking-widest text-gold">
                            <Crown className="h-3.5 w-3.5" /> Lugar de honra
                          </span>
                        )}
                        <span className="text-sm text-muted-foreground transition-colors group-hover:text-foreground">
                          {current ? "Colocar aqui" : phase === "loading" ? "Carregando…" : "Livre"}
                        </span>
                      </span>
                      {current && (
                        <span
                          className="text-lg leading-none text-muted-foreground/60 transition-colors group-hover:text-highlight"
                          aria-hidden
                        >
                          ▸
                        </span>
                      )}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ol>
      </section>

      <Dialog open={showResult} onOpenChange={setShowResult}>
        <DialogContent className="glass-strong max-h-[92vh] overflow-y-auto shadow-neon-strong sm:max-w-lg">
          <DialogHeader className="items-center text-center sm:text-center">
            <p className="font-hud text-[10px] font-bold uppercase tracking-[0.4em] glow-text-cyan">
              Rodada completa · 10/10
            </p>
            <DialogTitle className="font-display text-3xl uppercase">
              Seu <span className="text-gold">Top 10</span>
            </DialogTitle>
            <DialogDescription>
              Montado às cegas, sem volta. Orgulho ou arrependimento?
            </DialogDescription>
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
            onRetry={() => void recordRound(slots)}
            onOpenProfile={() => setShowResult(false)}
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
              onClick={handleCopy}
              className="h-auto min-h-9 whitespace-normal py-2"
            >
              <Copy /> Copiar como texto
            </Button>
          </div>
          <Button variant="hot" className="w-full" onClick={backToSetup}>
            <RotateCcw /> Jogar de novo
          </Button>

          {showResult && complete && (
            <CaptureStage nodeRef={image.nodeRef}>
              <RankingShareCard slots={slots} signature={signature} />
            </CaptureStage>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={confirmRestart} onOpenChange={setConfirmRestart}>
        <AlertDialogContent className="glass-strong">
          <AlertDialogHeader>
            <AlertDialogTitle>Recomeçar a rodada?</AlertDialogTitle>
            <AlertDialogDescription>
              Você já colocou {placed} {placed === 1 ? "anime" : "animes"} no ranking. Se recomeçar,
              essa rodada é descartada e não vai para o histórico.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Continuar jogando</AlertDialogCancel>
            <AlertDialogAction onClick={backToSetup}>Recomeçar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
