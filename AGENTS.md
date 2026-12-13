<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Project rules
- Game and opinion rules (slot locking, round size, rating range, tag list, storage parsing) live as pure functions in `src/lib/` and are covered by `src/test/blind-ranking.test.ts`; UI components only call them — keeps rules testable without rendering.
- Anime data comes from a Jikan v4-compatible API (Tenrai, `JIKAN_BASE`; the public api.jikan.moe shut down 2026-10-01), called from the browser only through the client in `src/lib/jikan.ts` (request spacing, 429/5xx backoff, timeout, mapping to `Anime`), tested in `src/test/jikan.test.ts`; components read it via TanStack Query (`fetchQuery`/`useQuery`) for caching — never `fetch` Jikan directly, or the rate-limit queue is bypassed.
- A saved opinion stores a snapshot of its anime (title, cover, genre, year) so the panel and share cards work without re-fetching; `src/data/animes.ts` only remains to restore takes saved before the API existed.
- Cloud data (profiles, hot_takes, blind_rankings, hot_take_reactions) is read/written from the browser with the generated Supabase client through `src/lib/cloud.ts`. Reads are public (community feed), so every "mine" query filters by `user_id` explicitly; RLS restricts writes to the owner and blocks reacting to your own take. Visitors fall back to localStorage: `useHotTakes` picks the store, `CloudSync` moves visitor data into the account after sign-in, and pure row/JSON conversions live in `src/lib/cloud-records.ts` (tested in `src/test/cloud-records.test.ts`) — one code path per store keeps guest and account behaviour in step.
- Tables (profiles, hot_takes, blind_rankings, hot_take_reactions) are SELECT-able by their owner only; public community data is read only through the views `hot_take_feed`, `blind_ranking_champions`, `public_profiles` and `public_blind_rankings` (security_invoker views over SECURITY DEFINER `*_rows()` functions exposing published columns and vote totals, never who voted) — keeps exposure column-limited without tautological RLS. Other people's data must never be read from the base tables.
- The community feed reads `hot_take_feed` so sorting by votes happens in the database; feed rules (sorts, reaction toggling, row mapping) are pure in `src/lib/feed.ts`, tested in `src/test/feed.test.ts`. Freshness comes from one timer in `CommunityFeed` that invalidates `feedKeys.all` every 15s while visible — row realtime can't reach non-owners under owner-only RLS.
- Sign-in is email/password only through the generated Supabase client; signup collects a display username, and `/reset-password` handles recovery links. No social providers in the UI.
- Auth state comes from the single `AuthProvider` listener in `__root.tsx` (`useAuth`/`useProfile`); never add other `onAuthStateChange` subscribers for app state.
- Read localStorage and shuffle only inside `useEffect` to avoid SSR hydration mismatches.
- Share images: fixed-size 1080×1350 cards in `src/components/share/` render off-screen via `CaptureStage` and are captured with `html2canvas-pro` (handles oklch); the PNG is pre-generated while the dialog is open so the click downloads synchronously and keeps user activation.
- Share cards load covers through a distinct URL (`shareCover`, adds `share=1`) — the page's own covers may be cached without CORS headers, and reusing them taints the capture.
- UI sounds are synthesized with the Web Audio API in `src/lib/sfx.ts` (no audio files); the mute flag is a module store read with `useSyncExternalStore`, loaded from localStorage in an effect.
- Achievements and feed highlights are pure rules in `src/lib/achievements.ts` and `src/lib/highlights.ts` (tested in `src/test/achievements.test.ts`); stats are derived client-side from `hot_take_feed` + ranking count, and the slot-#1 champion comes from the `blind_ranking_champions` view. Their query keys live under `feedKeys.all` so the feed's live channel refreshes them. Unlock toasts come only from the single `AchievementWatcher` in `__root.tsx`, which remembers seen ids per user in localStorage (first check records silently) — avoids repeat or duplicate announcements.
