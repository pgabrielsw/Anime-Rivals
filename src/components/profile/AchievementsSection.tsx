import { Lock, Medal } from "lucide-react";

import { ApiError } from "@/components/ApiStatus";
import { useAchievements } from "@/hooks/use-achievements";
import { cn } from "@/lib/utils";

/** "Conquistas" on Meu Perfil: unlocked badges glow gold, locked ones show progress. */
export function AchievementsSection({ userId }: { userId: string }) {
  const { list, isError, refetch } = useAchievements(userId);
  const unlockedCount = list?.filter((a) => a.unlocked).length ?? 0;

  return (
    <section aria-labelledby="profile-achievements">
      <div className="mb-4 flex items-end justify-between gap-3">
        <h2
          id="profile-achievements"
          className="flex items-center gap-2 font-display text-xl uppercase"
        >
          <Medal className="h-5 w-5 text-gold" /> <span className="text-neon">Conquistas</span>
        </h2>
        {list && (
          <span className="font-hud text-xs uppercase tracking-widest text-muted-foreground">
            <span className="text-gold">{unlockedCount}</span> de {list.length} conquistadas
          </span>
        )}
      </div>

      {isError && !list ? (
        <ApiError
          error={null}
          onRetry={() => void refetch()}
          title="Não deu para carregar"
          message="Suas conquistas não chegaram agora. Tente de novo."
        />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {list
            ? list.map((a) => (
                <li
                  key={a.id}
                  className={cn(
                    "animate-rise-in relative flex flex-col gap-3 overflow-hidden rounded-xl border p-4 transition-all duration-300",
                    a.unlocked
                      ? "border-gold/60 bg-gold/10 shadow-gold"
                      : "glass border-glass-border",
                  )}
                >
                  <div className="flex items-start gap-3">
                    <span
                      aria-hidden
                      className={cn(
                        "grid h-12 w-12 shrink-0 place-items-center rounded-xl text-2xl",
                        a.unlocked ? "bg-gold/20" : "bg-background/50 grayscale opacity-50",
                      )}
                    >
                      {a.emoji}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p
                        className={cn(
                          "font-display text-sm uppercase leading-tight",
                          a.unlocked ? "text-gold" : "text-foreground/80",
                        )}
                      >
                        {a.title}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {a.unlocked ? a.description : a.hint}
                      </p>
                    </div>
                    {!a.unlocked && (
                      <Lock
                        className="h-4 w-4 shrink-0 text-muted-foreground"
                        aria-label="Bloqueada"
                      />
                    )}
                  </div>
                  <div className="mt-auto">
                    <div className="mb-1 flex justify-between font-hud text-[10px] uppercase tracking-wider">
                      <span className={a.unlocked ? "text-gold" : "text-muted-foreground"}>
                        {a.unlocked ? "Conquistada" : a.current > 0 ? "Em andamento" : "Bloqueada"}
                      </span>
                      <span className="tabular-nums text-muted-foreground">
                        {Math.min(a.current, a.goal)}/{a.goal}
                      </span>
                    </div>
                    <div
                      className="h-1.5 overflow-hidden rounded-full bg-background/60"
                      role="progressbar"
                      aria-valuemin={0}
                      aria-valuemax={a.goal}
                      aria-valuenow={Math.min(a.current, a.goal)}
                      aria-label={`Progresso de ${a.title}`}
                    >
                      <div
                        className={cn(
                          "h-full rounded-full transition-all duration-700",
                          a.unlocked ? "bg-gold" : "bg-neon",
                        )}
                        style={{ width: `${a.percent}%` }}
                      />
                    </div>
                  </div>
                </li>
              ))
            : Array.from({ length: 4 }, (_, i) => (
                <li key={i} className="glass flex gap-3 rounded-xl p-4" aria-hidden>
                  <div className="skeleton-shimmer h-12 w-12 rounded-xl" />
                  <div className="flex-1 space-y-2 py-1">
                    <div className="skeleton-shimmer h-4 w-2/3 rounded" />
                    <div className="skeleton-shimmer h-3 w-full rounded" />
                  </div>
                </li>
              ))}
        </ul>
      )}
    </section>
  );
}
