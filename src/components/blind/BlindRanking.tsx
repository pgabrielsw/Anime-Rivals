import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Crown, Lock, RotateCcw, Shuffle, SlidersHorizontal, Trophy } from "lucide-react";

import { ApiError, NeonSpinner } from "@/components/ApiStatus";
import { CoverImage } from "@/components/CoverImage";
import { RankingResultDialog } from "@/components/topten/RankingResultDialog";
import { rankGlow } from "@/components/topten/rank-glow";
import { useRecordRanking } from "@/components/topten/useRecordRanking";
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
import type { Anime } from "@/data/animes";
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
import { fireConfetti } from "@/lib/export-image";
import { JikanError, RANKING_FILTERS, jikan, type RankingFilterId } from "@/lib/jikan";
import { playClick, playLevelUp, playPop } from "@/lib/sfx";
import { cn } from "@/lib/utils";
import { RoundSetup } from "./RoundSetup";

type Phase = "setup" | "loading" | "error" | "playing";

/** "Modo surpresa": 10 random anime, one at a time, each locked where it is placed. */
export function BlindRanking() {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<RankingFilterId>("top");
  const [phase, setPhase] = useState<Phase>("setup");
  const [error, setError] = useState<unknown>(null);
  const [queue, setQueue] = useState<Anime[] | null>(null);
  const [slots, setSlots] = useState<Slots>(createEmptySlots);
  const [lastPlaced, setLastPlaced] = useState<number | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [confirmRestart, setConfirmRestart] = useState(false);
  const roundRef = useRef(0);
  const { saveState, record, resetSaveState } = useRecordRanking();

  const resetBoard = () => {
    roundRef.current += 1;
    resetSaveState();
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

  const handlePlace = (index: number) => {
    if (!current || slots[index]) return;
    const next = placeAnime(slots, index, current);
    setSlots(next);
    setLastPlaced(index);
    if (isRoundComplete(next)) {
      playLevelUp();
      void record(next, "surpresa", filter);
      setTimeout(() => {
        setShowResult(true);
        void fireConfetti();
      }, 450);
    } else {
      playPop(placed);
    }
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,380px)_1fr] lg:gap-10">
      {/* Anime da vez */}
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

      {/* Posições */}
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

      <RankingResultDialog
        open={showResult}
        onOpenChange={setShowResult}
        slots={slots}
        mode="surpresa"
        saveState={saveState}
        onRetrySave={() => void record(slots, "surpresa", filter)}
        onPlayAgain={backToSetup}
      />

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
