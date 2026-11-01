import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Flame, Loader2, Trophy, Users } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { lovable } from "@/integrations/lovable/index";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Entrar com Google — Anime Rivals" },
      {
        name: "description",
        content:
          "Entre no Anime Rivals com sua conta Google para publicar opiniões no feed, reagir e guardar seus rankings às cegas.",
      },
      { property: "og:title", content: "Entrar no Anime Rivals" },
      {
        property: "og:description",
        content: "Publique suas opiniões de anime e dispute com a comunidade.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

const PERKS = [
  { icon: Users, text: "Publique suas opiniões no Feed da Comunidade" },
  { icon: Flame, text: "Concorde ou discorde das tretas dos outros" },
  { icon: Trophy, text: "Guarde o histórico dos seus rankings às cegas" },
] as const;

function AuthPage() {
  const { user, ready } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  // Already signed in (or just came back from Google): back to the app.
  useEffect(() => {
    if (ready && user) void navigate({ to: "/", search: {}, replace: true });
  }, [ready, user, navigate]);

  const handleGoogle = async () => {
    setBusy(true);
    try {
      const result = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: window.location.origin,
      });
      if (result.error) {
        toast.error("Não deu para entrar com o Google agora. Tente de novo.");
        return;
      }
      if (result.redirected) return;
      toast.success("Bem-vindo! 🔥");
      void navigate({ to: "/", search: {}, replace: true });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <Link
          to="/"
          search={{}}
          className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-highlight"
        >
          <ArrowLeft className="h-4 w-4" /> Voltar ao app
        </Link>
        <div className="glow-frame rounded-2xl">
          <div className="glass-strong rounded-[calc(1rem-2px)] border-0 p-6 sm:p-8">
            <p className="font-hud text-[10px] font-bold uppercase tracking-[0.35em] glow-text-cyan">
              アニメ // Player select
            </p>
            <h1 className="mt-2 font-display text-3xl uppercase">
              <span className="text-neon">Anime</span> Rivals
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Entre ou crie sua conta em um clique com o Google.
            </p>

            <ul className="mt-6 space-y-2.5">
              {PERKS.map(({ icon: Icon, text }) => (
                <li key={text} className="glass flex items-center gap-3 rounded-xl p-3 text-sm">
                  <Icon className="h-5 w-5 shrink-0 text-highlight" aria-hidden />
                  {text}
                </li>
              ))}
            </ul>

            <Button
              type="button"
              variant="hot"
              size="lg"
              className="mt-6 w-full"
              disabled={busy}
              onClick={() => void handleGoogle()}
            >
              {busy ? <Loader2 className="animate-spin" /> : <GoogleMark />} Continuar com Google
            </Button>
            <p className="mt-3 text-center text-xs text-muted-foreground">
              Seu nome e foto do Google aparecem no seu perfil público.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="h-4 w-4">
      <path
        fill="currentColor"
        d="M21.35 11.1H12v2.98h5.35c-.23 1.4-1.66 4.1-5.35 4.1-3.22 0-5.85-2.67-5.85-5.95S8.78 6.28 12 6.28c1.83 0 3.06.78 3.76 1.45l2.57-2.47C16.68 3.72 14.55 2.8 12 2.8 6.92 2.8 2.8 6.92 2.8 12s4.12 9.2 9.2 9.2c5.31 0 8.83-3.73 8.83-8.98 0-.6-.07-1.06-.15-1.52z"
      />
    </svg>
  );
}
