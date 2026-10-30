import { Link } from "@tanstack/react-router";
import { CloudOff, LogIn } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Invites visitors to create an account so their data is kept in the cloud. */
export function GuestBanner({
  title = "Modo visitante",
  message = "Suas opiniões ficam só neste navegador. Crie uma conta para guardá-las na nuvem e não perder nada.",
  className,
}: {
  title?: string;
  message?: string;
  className?: string | undefined;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3 rounded-xl border border-neon-pink/40 bg-neon-pink/10 p-3 sm:flex-row sm:items-center",
        className,
      )}
    >
      <CloudOff className="hidden h-6 w-6 shrink-0 text-neon-pink sm:block" aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold">{title}</p>
        <p className="text-xs text-muted-foreground">{message}</p>
      </div>
      <Button asChild variant="hot" size="sm" className="shrink-0">
        <Link to="/auth">
          <LogIn /> Entrar / Cadastrar
        </Link>
      </Button>
    </div>
  );
}
