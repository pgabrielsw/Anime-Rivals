import { useSyncExternalStore } from "react";
import { Hourglass, RefreshCw, WifiOff } from "lucide-react";

import { Button } from "@/components/ui/button";
import { friendlyError, jikan } from "@/lib/jikan";
import { cn } from "@/lib/utils";

/** Friendly API failure box with a retry button. */
export function ApiError({
  error,
  onRetry,
  className,
  title = "Ops, deu ruim no MyAnimeList",
  message,
}: {
  error: unknown;
  onRetry: () => void;
  className?: string | undefined;
  title?: string;
  message?: string;
}) {
  return (
    <div
      role="alert"
      className={cn(
        "glass animate-rise-in flex flex-col items-center gap-3 rounded-2xl border-neon-pink/40 p-6 text-center",
        className,
      )}
    >
      <WifiOff
        className="h-9 w-9 text-neon-pink drop-shadow-[0_0_10px_var(--neon-pink)]"
        aria-hidden
      />
      <div>
        <p className="font-display text-lg uppercase">{title}</p>
        <p className="mt-1 text-sm text-muted-foreground">{message ?? friendlyError(error)}</p>
      </div>
      <Button variant="hot" onClick={onRetry}>
        <RefreshCw /> Tentar Novamente
      </Button>
    </div>
  );
}

const serverSnapshot = () => false;

/** Small floating notice while the app waits out a MyAnimeList rate limit. */
export function RateLimitNotice() {
  const waiting = useSyncExternalStore(jikan.subscribe, jikan.isWaiting, serverSnapshot);
  if (!waiting) return null;
  return (
    <div
      role="status"
      className="glass-strong animate-rise-in fixed bottom-20 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full px-4 py-2 text-xs shadow-cyan"
    >
      <Hourglass
        className="h-4 w-4 animate-spin text-highlight [animation-duration:2s]"
        aria-hidden
      />
      Muita gente consultando o MyAnimeList — tentando de novo em instantes…
    </div>
  );
}

/** Neon spinner with a label, for list and round loading. */
export function NeonSpinner({
  label,
  className,
}: {
  label: string;
  className?: string | undefined;
}) {
  return (
    <div role="status" className={cn("flex flex-col items-center gap-3 text-center", className)}>
      <span className="neon-spinner h-12 w-12" aria-hidden />
      <p className="font-hud text-xs uppercase tracking-widest text-muted-foreground">{label}</p>
    </div>
  );
}
