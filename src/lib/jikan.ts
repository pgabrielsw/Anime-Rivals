import type { Anime } from "@/data/animes";

/**
 * MyAnimeList data through a Jikan v4-compatible API (called from the browser).
 * The public api.jikan.moe was shut down on 2026-10-01; Tenrai serves the same
 * schema (limit ~120 requests/minute per IP). Every call goes through a small
 * queue that spaces requests and retries politely on 429 / 5xx.
 */

export const JIKAN_BASE = "https://api.tenrai.org/v1";
export const MIN_GAP_MS = 400;
export const MAX_RETRIES = 3;
export const REQUEST_TIMEOUT_MS = 12_000;
export const SEARCH_MIN_CHARS = 3;
export const SEARCH_DEBOUNCE_MS = 400;

/* ---------- Raw API shape (only the fields we use) ---------- */

type JikanImageSet = { image_url?: string | null; large_image_url?: string | null };

export type JikanAnime = {
  mal_id: number;
  title: string;
  title_english?: string | null;
  year?: number | null;
  images?: { jpg?: JikanImageSet; webp?: JikanImageSet };
  genres?: { name: string }[];
  demographics?: { name: string }[];
  aired?: { prop?: { from?: { year?: number | null } } };
};

export type JikanList = { data: JikanAnime[] };

/* ---------- Mapping ---------- */

const GENRE_PT: Record<string, string> = {
  Action: "Ação",
  Adventure: "Aventura",
  "Avant Garde": "Vanguarda",
  Comedy: "Comédia",
  Drama: "Drama",
  Ecchi: "Ecchi",
  Fantasy: "Fantasia",
  Gourmet: "Culinária",
  Horror: "Terror",
  Mystery: "Mistério",
  Romance: "Romance",
  "Sci-Fi": "Ficção Científica",
  "Slice of Life": "Cotidiano",
  Sports: "Esportes",
  Supernatural: "Sobrenatural",
  Suspense: "Suspense",
  Shounen: "Shounen",
  Shoujo: "Shoujo",
  Seinen: "Seinen",
  Josei: "Josei",
};

/** First meaningful genre, in Portuguese ("Award Winning" is a label, not a genre). */
export function genreLabel(raw: Pick<JikanAnime, "genres" | "demographics">): string {
  const names = [...(raw.genres ?? []), ...(raw.demographics ?? [])]
    .map((g) => g.name)
    .filter((n) => n && n !== "Award Winning");
  const first = names[0];
  return first ? (GENRE_PT[first] ?? first) : "Anime";
}

export function toAnime(raw: JikanAnime): Anime {
  const image =
    raw.images?.jpg?.large_image_url ??
    raw.images?.webp?.large_image_url ??
    raw.images?.jpg?.image_url ??
    "";
  return {
    id: `mal-${raw.mal_id}`,
    title: raw.title_english?.trim() || raw.title,
    image,
    genre: genreLabel(raw),
    year: raw.year ?? raw.aired?.prop?.from?.year ?? null,
  };
}

/** Map a list response, dropping repeats (Jikan pages can overlap) and covers-less entries. */
export function toAnimeList(lists: JikanList[]): Anime[] {
  const seen = new Set<string>();
  const out: Anime[] = [];
  for (const list of lists) {
    for (const raw of list.data ?? []) {
      const anime = toAnime(raw);
      if (!anime.image || seen.has(anime.id)) continue;
      seen.add(anime.id);
      out.push(anime);
    }
  }
  return out;
}

/* ---------- Ranking filters ---------- */

export type RankingFilterId = "top" | "season" | "action" | "retro";

export const RANKING_FILTERS: Record<
  RankingFilterId,
  { label: string; hint: string; paths: string[] }
> = {
  top: {
    label: "Mais Populares da História",
    hint: "O topo do MyAnimeList",
    paths: ["/top/anime?sfw=true&limit=25&page=1", "/top/anime?sfw=true&limit=25&page=2"],
  },
  season: {
    label: "Em Exibição / Temporada Atual",
    hint: "O que está passando agora",
    paths: ["/seasons/now?sfw=true&limit=25&page=1", "/seasons/now?sfw=true&limit=25&page=2"],
  },
  action: {
    label: "Animes de Ação/Shounen",
    hint: "Porradaria e power-ups",
    paths: [
      "/anime?genres=1,27&order_by=members&sort=desc&sfw=true&limit=25&page=1",
      "/anime?genres=1,27&order_by=members&sort=desc&sfw=true&limit=25&page=2",
    ],
  },
  retro: {
    label: "Animes Retrô (Anos 90/2000)",
    hint: "Clássicos de 1990 a 2009",
    paths: [
      "/anime?start_date=1990-01-01&end_date=2009-12-31&type=tv&order_by=members&sort=desc&sfw=true&limit=25&page=1",
      "/anime?start_date=1990-01-01&end_date=2009-12-31&type=tv&order_by=members&sort=desc&sfw=true&limit=25&page=2",
    ],
  },
};

export const RANKING_FILTER_IDS = Object.keys(RANKING_FILTERS) as RankingFilterId[];

export function searchPath(query: string): string {
  return `/anime?q=${encodeURIComponent(query.trim())}&sfw=true&limit=12`;
}

export const POPULAR_PATH = "/top/anime?filter=bypopularity&sfw=true&limit=24";

export function canSearch(query: string): boolean {
  return query.trim().length >= SEARCH_MIN_CHARS;
}

/* ---------- Errors & retry policy ---------- */

export type JikanErrorKind = "rate" | "server" | "network" | "request";

export class JikanError extends Error {
  constructor(
    readonly kind: JikanErrorKind,
    readonly status?: number,
  ) {
    super(`Jikan ${kind}${status ? ` (${status})` : ""}`);
    this.name = "JikanError";
  }
}

/** Friendly Portuguese message for any failure. */
export function friendlyError(err: unknown): string {
  const kind = err instanceof JikanError ? err.kind : "network";
  switch (kind) {
    case "rate":
      return "O MyAnimeList está recebendo pedidos demais agora. Espere uns segundos e tente de novo.";
    case "server":
      return "O MyAnimeList não respondeu direito desta vez. Normalmente volta rapidinho.";
    case "request":
      return "Não deu para buscar esses animes. Tente outro termo ou filtro.";
    default:
      return "Sem conexão com o MyAnimeList. Confira sua internet e tente de novo.";
  }
}

/** Wait before retry: honor Retry-After (seconds) when given, else 1s, 2s, 4s… capped at 8s. */
export function retryDelay(attempt: number, retryAfter?: string | null): number {
  const seconds = retryAfter ? Number(retryAfter) : NaN;
  const ms = Number.isFinite(seconds) && seconds > 0 ? seconds * 1000 : 1000 * 2 ** attempt;
  return Math.min(ms, 8000);
}

function retryable(status: number) {
  return status === 429 || status >= 500;
}

/* ---------- Client ---------- */

type ClientDeps = {
  fetch?: typeof fetch;
  now?: () => number;
  sleep?: (ms: number, signal?: AbortSignal) => Promise<void>;
  minGapMs?: number;
  timeoutMs?: number;
};

function abortError() {
  return new DOMException("Aborted", "AbortError");
}

function defaultSleep(ms: number, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal?.aborted) return reject(abortError());
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(abortError());
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

export function createJikanClient(deps: ClientDeps = {}) {
  const doFetch = deps.fetch ?? ((...args: Parameters<typeof fetch>) => fetch(...args));
  const now = deps.now ?? (() => Date.now());
  const sleep = deps.sleep ?? defaultSleep;
  const minGap = deps.minGapMs ?? MIN_GAP_MS;
  const timeoutMs = deps.timeoutMs ?? REQUEST_TIMEOUT_MS;

  let nextSlot = 0;
  let waiting = 0;
  const listeners = new Set<() => void>();
  const setWaiting = (delta: number) => {
    waiting = Math.max(0, waiting + delta);
    listeners.forEach((l) => l());
  };

  /** Reserve the next free slot in the queue so calls never burst. */
  async function takeTurn(signal?: AbortSignal) {
    const t = now();
    const start = Math.max(t, nextSlot);
    nextSlot = start + minGap;
    if (start > t) await sleep(start - t, signal);
  }

  async function once(path: string, signal?: AbortSignal): Promise<Response> {
    const controller = new AbortController();
    const onAbort = () => controller.abort();
    signal?.addEventListener("abort", onAbort, { once: true });
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await doFetch(`${JIKAN_BASE}${path}`, { signal: controller.signal });
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener("abort", onAbort);
    }
  }

  async function request<T>(path: string, signal?: AbortSignal): Promise<T> {
    for (let attempt = 0; ; attempt++) {
      await takeTurn(signal);
      let res: Response;
      try {
        res = await once(path, signal);
      } catch (err) {
        if (signal?.aborted) throw abortError();
        if (attempt < 1) {
          await sleep(retryDelay(attempt), signal);
          continue;
        }
        throw new JikanError("network");
      }
      if (res.ok) return (await res.json()) as T;
      if (retryable(res.status) && attempt < MAX_RETRIES) {
        setWaiting(1);
        try {
          await sleep(retryDelay(attempt, res.headers.get("Retry-After")), signal);
        } finally {
          setWaiting(-1);
        }
        continue;
      }
      throw new JikanError(
        res.status === 429 ? "rate" : res.status >= 500 ? "server" : "request",
        res.status,
      );
    }
  }

  return {
    request,
    /** Up to 50 anime for a ranking filter (two pages, fetched one after the other). */
    async rankingPool(filter: RankingFilterId, signal?: AbortSignal): Promise<Anime[]> {
      const pages: JikanList[] = [];
      for (const path of RANKING_FILTERS[filter].paths) {
        pages.push(await request<JikanList>(path, signal));
      }
      return toAnimeList(pages);
    },
    async search(query: string, signal?: AbortSignal): Promise<Anime[]> {
      return toAnimeList([await request<JikanList>(searchPath(query), signal)]);
    },
    async popular(signal?: AbortSignal): Promise<Anime[]> {
      return toAnimeList([await request<JikanList>(POPULAR_PATH, signal)]);
    },
    /** True while the client is backing off after a rate limit. */
    isWaiting: () => waiting > 0,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

export const jikan = createJikanClient();
