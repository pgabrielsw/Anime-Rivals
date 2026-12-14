import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Crown,
  Loader2,
  Plus,
  RotateCcw,
  Save,
  Search,
  Trophy,
  X,
} from "lucide-react";

import { ApiError } from "@/components/ApiStatus";
import { CoverImage } from "@/components/CoverImage";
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
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { animeMeta, type Anime } from "@/data/animes";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import {
  SLOT_COUNT,
  addAnime,
  createEmptySlots,
  filledCount,
  hasAnime,
  isRoundComplete,
  moveSlot,
  nextEmptySlot,
  removeAt,
  type Slots,
} from "@/lib/blind-ranking";
import { fireConfetti } from "@/lib/export-image";
import { SEARCH_DEBOUNCE_MS, SEARCH_MIN_CHARS, canSearch, jikan } from "@/lib/jikan";
import { playClick, playLevelUp, playPop } from "@/lib/sfx";
import { cn } from "@/lib/utils";
import { RankingResultDialog } from "./RankingResultDialog";
import { rankGlow } from "./rank-glow";
import { useRecordRanking } from "./useRecordRanking";

const slotsKey = (slots: Slots) => slots.map((a) => a?.id ?? "-").join(",");

/** "Do meu jeito" (default): search any anime, add it, reorder freely, then save. */
export function ManualRanking() {
  const [slots, setSlots] = useState<Slots>(createEmptySlots);
  const [target, setTarget] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [savedKey, setSavedKey] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const { saveState, record, resetSaveState } = useRecordRanking();

  const placed = filledCount(slots);
  const complete = isRoundComplete(slots);
  const nextSlot = target ?? nextEmptySlot(slots);
  const alreadySaved = complete && savedKey === slotsKey(slots);

  const update = (next: Slots) => {
    setSlots(next);
    if (target !== null && next[target] !== null) setTarget(null);
  };

  const handleAdd = (anime: Anime) => {
    const next = addAnime(slots, anime, target);
    if (next === slots) return;
    const position = next.findIndex((a) => a?.id === anime.id) + 1;
    update(next);
    setNotice(`${anime.title} entrou em ${position}º lugar.`);
    playPop(placed);
  };

  const handleRemove = (index: number) => {
    const anime = slots[index];
    update(removeAt(slots, index));
    setTarget(index);
    if (anime) setNotice(`${anime.title} saiu do seu Top 10.`);
    playClick();
  };

  const handleMove = (from: number, to: number) => {
    update(moveSlot(slots, from, to));
    playClick();
  };

  const handleSave = () => {
    if (!complete) return;
    if (!alreadySaved) {
      playLevelUp();
      setSavedKey(slotsKey(slots));
      void record(slots, "manual", null);
    }
    setShowResult(true);
    void fireConfetti();
  };

  const clearAll = () => {
    setSlots(createEmptySlots());
    setTarget(null);
    setNotice(null);
    setSavedKey(null);
    setShowResult(false);
    resetSaveState();
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,380px)_1fr] lg:gap-10">
      <section aria-labelledby="pick-anime" className="lg:sticky lg:top-6 lg:self-start">
        <div className="glass rounded-2xl p-5 sm:p-6">
          <h2 id="pick-anime" className="font-hud text-sm font-bold uppercase text-neon">
            Escolha seus animes
          </h2>
          <p className="mt-2 text-sm text-muted-foreground" aria-live="polite">
            {complete
              ? "Seu Top 10 está completo. Ajuste a ordem se quiser e salve."
              : notice
                ? `${notice} O próximo vai para o ${nextSlot! + 1}º lugar.`
                : `Busque um anime e adicione. O próximo vai para o ${nextSlot! + 1}º lugar.`}
          </p>
          <AnimePicker slots={slots} full={complete} onAdd={handleAdd} />
        </div>
      </section>

      <section aria-labelledby="manual-slots-title">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
          <h2 id="manual-slots-title" className="font-display text-2xl uppercase sm:text-3xl">
            Seu Top <span className="text-neon">10</span>
          </h2>
          <p className="font-hud text-xs uppercase text-muted-foreground">
            {placed} de {SLOT_COUNT} escolhidos
          </p>
        </div>

        <ol className="grid gap-2.5">
          {slots.map((anime, index) => {
            const position = index + 1;
            const honor = position === 1;
            const isTarget = !anime && nextSlot === index && !complete;
            return (
              <li
                key={position}
                className={cn(
                  "arcade-slot relative flex items-center gap-3 overflow-hidden rounded-xl px-3 sm:gap-4 sm:px-4",
                  honor ? "arcade-slot-gold h-24" : "h-[4.5rem]",
                  isTarget && "ring-2 ring-highlight",
                )}
              >
                <span
                  className={cn(
                    "shrink-0 text-center font-hud font-black tabular-nums",
                    honor ? "w-14 text-4xl" : "w-12 text-3xl",
                    rankGlow(position, anime !== null),
                  )}
                >
                  {position.toString().padStart(2, "0")}
                </span>

                {anime ? (
                  <>
                    <div
                      key={anime.id}
                      className="animate-slot-content flex min-w-0 flex-1 items-center gap-3"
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
                      <div className="min-w-0 flex-1">
                        {honor && (
                          <p className="flex items-center gap-1 font-hud text-[10px] uppercase tracking-widest text-gold">
                            <Crown className="h-3 w-3" aria-hidden /> Lugar de honra
                          </p>
                        )}
                        <p className={cn("truncate font-bold", honor && "text-lg")}>
                          {anime.title}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">{animeMeta(anime)}</p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-0.5">
                      <SlotAction
                        label={`Subir ${anime.title} para ${position - 1}º`}
                        disabled={index === 0}
                        onClick={() => handleMove(index, index - 1)}
                      >
                        <ArrowUp />
                      </SlotAction>
                      <SlotAction
                        label={`Descer ${anime.title} para ${position + 1}º`}
                        disabled={index === SLOT_COUNT - 1}
                        onClick={() => handleMove(index, index + 1)}
                      >
                        <ArrowDown />
                      </SlotAction>
                      <SlotAction
                        label={`Tirar ${anime.title} do Top 10`}
                        onClick={() => handleRemove(index)}
                        danger
                      >
                        <X />
                      </SlotAction>
                    </div>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setTarget(index)}
                    aria-pressed={isTarget}
                    className="flex min-w-0 flex-1 items-center justify-between gap-2 self-stretch text-left text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    <span>
                      {honor && (
                        <span className="flex items-center gap-1 font-hud text-[10px] uppercase tracking-widest text-gold">
                          <Crown className="h-3 w-3" aria-hidden /> Lugar de honra
                        </span>
                      )}
                      {isTarget ? (
                        <span className="text-highlight">O próximo anime vem para cá</span>
                      ) : (
                        "Livre — toque para escolher este lugar"
                      )}
                    </span>
                  </button>
                )}
              </li>
            );
          })}
        </ol>

        <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <Button
            variant="ghost"
            size="sm"
            disabled={placed === 0}
            onClick={() => setConfirmClear(true)}
            className="text-muted-foreground hover:text-highlight"
          >
            <RotateCcw /> Começar do zero
          </Button>
          <Button variant="hot" size="lg" disabled={!complete} onClick={handleSave}>
            {alreadySaved ? (
              <>
                <Trophy /> Ver meu Top 10
              </>
            ) : complete ? (
              <>
                <Save /> Salvar meu Top 10
              </>
            ) : (
              `Faltam ${SLOT_COUNT - placed}`
            )}
          </Button>
        </div>
      </section>

      <RankingResultDialog
        open={showResult}
        onOpenChange={setShowResult}
        slots={slots}
        mode="manual"
        saveState={saveState}
        onRetrySave={() => void record(slots, "manual", null)}
        onPlayAgain={clearAll}
      />

      <AlertDialog open={confirmClear} onOpenChange={setConfirmClear}>
        <AlertDialogContent className="glass-strong">
          <AlertDialogHeader>
            <AlertDialogTitle>Começar do zero?</AlertDialogTitle>
            <AlertDialogDescription>
              Os {placed} {placed === 1 ? "anime escolhido sai" : "animes escolhidos saem"} da
              lista. {alreadySaved ? "O Top 10 que você salvou continua no histórico." : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Manter</AlertDialogCancel>
            <AlertDialogAction onClick={clearAll}>Começar do zero</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function SlotAction({
  label,
  disabled,
  danger,
  onClick,
  children,
}: {
  label: string;
  disabled?: boolean;
  danger?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      disabled={disabled}
      onClick={onClick}
      aria-label={label}
      title={label}
      className={cn(
        "h-8 w-8 text-muted-foreground",
        danger
          ? "hover:bg-destructive/15 hover:text-destructive"
          : "hover:bg-highlight/10 hover:text-highlight",
      )}
    >
      {children}
    </Button>
  );
}

/** Search box + results (popular anime when empty), each with an "add" button. */
function AnimePicker({
  slots,
  full,
  onAdd,
}: {
  slots: Slots;
  full: boolean;
  onAdd: (anime: Anime) => void;
}) {
  const [query, setQuery] = useState("");
  const debounced = useDebouncedValue(query, SEARCH_DEBOUNCE_MS);
  const term = debounced.trim();
  const searching = canSearch(term);

  // Same query keys as the opinions search, so results are shared from cache.
  const results = useQuery<Anime[]>({
    queryKey: searching ? ["jikan-search", term.toLowerCase()] : ["jikan-popular"],
    queryFn: ({ signal }) => (searching ? jikan.search(term, signal) : jikan.popular(signal)),
    staleTime: 10 * 60_000,
    retry: false,
    placeholderData: (prev) => (searching ? prev : undefined),
  });

  const busy = query.trim() !== term || results.isFetching;
  const tooShort = query.trim().length > 0 && !canSearch(query);
  const list = results.data ?? [];

  return (
    <div className="mt-4 flex flex-col gap-3">
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-highlight"
          aria-hidden
        />
        <Input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Busque qualquer anime…"
          aria-label="Buscar anime para o Top 10"
          className="glass h-11 rounded-xl pl-9 pr-9 [&::-webkit-search-cancel-button]:hidden"
        />
        <div className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center">
          {busy && query ? (
            <Loader2 className="h-4 w-4 animate-spin text-highlight" aria-label="Buscando" />
          ) : query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="rounded-md p-1 text-muted-foreground transition-colors hover:text-foreground"
              aria-label="Limpar busca"
            >
              <X className="h-4 w-4" />
            </button>
          ) : null}
        </div>
      </div>

      <p className="font-hud text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
        {tooShort
          ? `Continue digitando… (mínimo de ${SEARCH_MIN_CHARS} letras)`
          : searching
            ? `Resultados para “${term}”`
            : "Sugestões em alta"}
      </p>

      {results.isError && !results.data ? (
        <ApiError error={results.error} onRetry={() => void results.refetch()} />
      ) : results.isPending ? (
        <div className="space-y-2" aria-hidden>
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="skeleton-shimmer h-16 rounded-xl" />
          ))}
        </div>
      ) : list.length === 0 ? (
        <p className="rounded-xl border border-dashed border-glass-border p-5 text-center text-sm text-muted-foreground">
          Não achamos nenhum anime com esse nome. Tente o título em inglês ou em japonês.
        </p>
      ) : (
        <ul
          className={cn(
            "max-h-[50vh] space-y-2 overflow-y-auto pr-1 lg:max-h-[calc(100vh-20rem)]",
            results.isPlaceholderData && "opacity-60 transition-opacity",
          )}
        >
          {list.map((anime) => {
            const chosen = hasAnime(slots, anime.id);
            return (
              <li key={anime.id} className="glass flex items-center gap-3 rounded-xl p-2">
                <CoverImage
                  src={anime.image}
                  alt=""
                  lazy
                  className="h-14 w-10 shrink-0 rounded-md"
                />
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-sm font-bold leading-tight">{anime.title}</p>
                  <p className="truncate text-xs text-muted-foreground">{animeMeta(anime)}</p>
                </div>
                {chosen ? (
                  <span className="flex shrink-0 items-center gap-1 px-2 text-xs text-tag-acclaim">
                    <Check className="h-4 w-4" aria-hidden /> No Top 10
                  </span>
                ) : (
                  <Button
                    type="button"
                    variant="neon"
                    size="sm"
                    disabled={full}
                    onClick={() => onAdd(anime)}
                    aria-label={`Adicionar ${anime.title} ao Top 10`}
                    className="h-8 shrink-0 px-2.5 text-xs"
                  >
                    <Plus /> Adicionar
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
