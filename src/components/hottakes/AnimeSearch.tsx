import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Loader2, Search, X } from "lucide-react";

import { ApiError } from "@/components/ApiStatus";
import { Input } from "@/components/ui/input";
import type { Anime } from "@/data/animes";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import type { HotTakeMap } from "@/lib/hot-takes";
import { SEARCH_DEBOUNCE_MS, SEARCH_MIN_CHARS, canSearch, jikan } from "@/lib/jikan";
import { cn } from "@/lib/utils";
import { HotTakeCard, HotTakeCardSkeleton } from "./HotTakeCard";

type Props = {
  takes: HotTakeMap;
  onOpen: (anime: Anime) => void;
  onShare: (animeId: string) => void;
};

/** Live MyAnimeList search (debounced). With no query, shows the most popular anime. */
export function AnimeSearch({ takes, onOpen, onShare }: Props) {
  const [query, setQuery] = useState("");
  const debounced = useDebouncedValue(query, SEARCH_DEBOUNCE_MS);
  const term = debounced.trim();
  const searching = canSearch(term);

  const results = useQuery<Anime[]>({
    queryKey: searching ? ["jikan-search", term.toLowerCase()] : ["jikan-popular"],
    queryFn: ({ signal }) => (searching ? jikan.search(term, signal) : jikan.popular(signal)),
    staleTime: 10 * 60_000,
    retry: false,
    // Keep the last results on screen while the next search loads.
    placeholderData: (prev) => (searching ? prev : undefined),
  });

  const typing = query.trim() !== term;
  const busy = typing || results.isFetching;
  const tooShort = query.trim().length > 0 && !canSearch(query);
  const list = results.data ?? [];

  return (
    <div className="flex flex-col gap-5">
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-highlight"
          aria-hidden
        />
        <Input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Busque qualquer anime…"
          aria-label="Buscar anime"
          className="glass h-12 rounded-xl pl-12 pr-12 text-base shadow-neon focus-visible:shadow-cyan [&::-webkit-search-cancel-button]:hidden"
        />
        <div className="absolute right-3 top-1/2 flex -translate-y-1/2 items-center">
          {busy && query ? (
            <Loader2 className="h-5 w-5 animate-spin text-highlight" aria-label="Buscando" />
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

      <div className="flex items-baseline justify-between gap-2">
        <h3 className="font-hud text-xs font-bold uppercase tracking-widest text-muted-foreground">
          {searching ? (
            <>
              Resultados para <span className="text-highlight">“{term}”</span>
            </>
          ) : (
            "Em alta no MyAnimeList"
          )}
        </h3>
        {tooShort && (
          <p className="text-xs text-muted-foreground">
            Continue digitando… (mínimo de {SEARCH_MIN_CHARS} letras)
          </p>
        )}
      </div>

      {results.isError && !results.data ? (
        <ApiError error={results.error} onRetry={() => void results.refetch()} />
      ) : results.isPending ? (
        <ResultGrid>
          {Array.from({ length: 8 }, (_, i) => (
            <HotTakeCardSkeleton key={i} />
          ))}
        </ResultGrid>
      ) : list.length === 0 ? (
        <div className="glass rounded-2xl p-8 text-center">
          <p className="font-bold">Não achamos nenhum anime com esse nome.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Tente o título em inglês ou em japonês (ex.: “Shingeki no Kyojin”).
          </p>
        </div>
      ) : (
        <ResultGrid className={cn(results.isPlaceholderData && "opacity-60 transition-opacity")}>
          {list.map((anime) => (
            <HotTakeCard
              key={anime.id}
              anime={anime}
              saved={takes[anime.id]}
              onOpen={onOpen}
              onShare={onShare}
            />
          ))}
        </ResultGrid>
      )}
    </div>
  );
}

function ResultGrid({
  className,
  children,
}: {
  className?: string | undefined;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4", className)}>
      {children}
    </div>
  );
}
