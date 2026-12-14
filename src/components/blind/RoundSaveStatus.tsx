import { Link } from "@tanstack/react-router";
import { CheckCircle2, Loader2, RefreshCw } from "lucide-react";

import { GuestBanner } from "@/components/auth/GuestBanner";
import { Button } from "@/components/ui/button";

export type SaveState = "idle" | "saving" | "saved" | "error" | "guest";

/** Shows whether the finished round reached the player's history. */
export function RoundSaveStatus({
  state,
  onRetry,
  onOpenProfile,
}: {
  state: SaveState;
  onRetry: () => void;
  onOpenProfile: () => void;
}) {
  if (state === "idle") return null;
  if (state === "guest") {
    return (
      <GuestBanner
        title="Quer guardar esse Top 10?"
        message="Entre ou crie uma conta e ele vai direto para o seu histórico — nada se perde."
      />
    );
  }
  return (
    <div
      role="status"
      className="glass flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm"
    >
      {state === "saving" ? (
        <span className="flex items-center gap-2 text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin text-highlight" /> Salvando no seu histórico…
        </span>
      ) : state === "saved" ? (
        <>
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-tag-acclaim" /> Salvo no seu histórico
          </span>
          <Link
            to="/"
            search={{ tab: "perfil" }}
            onClick={onOpenProfile}
            className="text-xs text-highlight hover:underline"
          >
            Ver no perfil
          </Link>
        </>
      ) : (
        <>
          <span className="text-neon-pink">Não deu para salvar no histórico.</span>
          <Button variant="ghost" size="sm" onClick={onRetry} className="h-7 text-highlight">
            <RefreshCw /> Tentar de novo
          </Button>
        </>
      )}
    </div>
  );
}
