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
- All state is client-side (React state + localStorage); read localStorage and shuffle only inside `useEffect` to avoid SSR hydration mismatches.
