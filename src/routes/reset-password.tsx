import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, CheckCircle2, KeyRound, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { NeonSpinner } from "@/components/ApiStatus";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { validatePasswordReset } from "@/lib/auth-validation";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Redefinir senha — Anime Rivals" },
      {
        name: "description",
        content: "Escolha uma nova senha para acessar sua conta no Anime Rivals.",
      },
      { property: "og:title", content: "Redefinir senha no Anime Rivals" },
      { property: "og:description", content: "Recupere o acesso à sua conta do Anime Rivals." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ResetPasswordPage,
});

type RecoveryState = "checking" | "ready" | "invalid" | "done";

function ResetPasswordPage() {
  const [state, setState] = useState<RecoveryState>("checking");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const prepareRecovery = async () => {
      const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
      const isRecovery = hash.get("type") === "recovery";
      const code = new URLSearchParams(window.location.search).get("code");

      if (code) {
        const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
        if (active) setState(exchangeError ? "invalid" : "ready");
        return;
      }
      if (isRecovery) {
        const { data, error: sessionError } = await supabase.auth.getSession();
        if (active) setState(!sessionError && data.session ? "ready" : "invalid");
        return;
      }
      if (active) setState("invalid");
    };

    void prepareRecovery();
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const invalid = validatePasswordReset(password, confirmPassword);
    if (invalid) {
      setError(
        invalid === "password"
          ? "A nova senha deve ter pelo menos 6 caracteres."
          : "As senhas não coincidem.",
      );
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) {
        setError("Não foi possível salvar a nova senha. Abra novamente o link enviado por e-mail.");
        return;
      }
      setState("done");
      toast.success("Senha redefinida com sucesso!");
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
          <div className="glass-strong rounded-[calc(1rem-2px)] border-0 p-6 text-center sm:p-8">
            <KeyRound className="mx-auto h-10 w-10 text-highlight" aria-hidden />
            <h1 className="mt-4 font-display text-2xl uppercase">
              Nova <span className="text-neon">senha</span>
            </h1>

            {state === "checking" && <NeonSpinner label="Validando seu link…" className="py-10" />}

            {state === "invalid" && (
              <div className="mt-5">
                <p className="text-sm text-muted-foreground">
                  Este link é inválido ou expirou. Solicite uma nova recuperação de senha.
                </p>
                <Button asChild variant="hot" className="mt-5 w-full">
                  <Link to="/auth">Recuperar minha senha</Link>
                </Button>
              </div>
            )}

            {state === "done" && (
              <div className="mt-5">
                <CheckCircle2 className="mx-auto h-10 w-10 text-tag-acclaim" aria-hidden />
                <p className="mt-3 text-sm text-muted-foreground">
                  Sua senha foi alterada. Você já pode voltar ao Anime Rivals.
                </p>
                <Button asChild variant="hot" className="mt-5 w-full">
                  <Link to="/" search={{}}>
                    Voltar ao Anime Rivals
                  </Link>
                </Button>
              </div>
            )}

            {state === "ready" && (
              <form className="mt-6 space-y-4 text-left" onSubmit={(event) => void handleSubmit(event)}>
                <p className="text-sm text-muted-foreground">
                  Digite e confirme a nova senha da sua conta.
                </p>
                <div className="space-y-2">
                  <Label htmlFor="new-password">Nova senha</Label>
                  <Input
                    id="new-password"
                    type="password"
                    autoComplete="new-password"
                    placeholder="Mínimo de 6 caracteres"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    disabled={busy}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="confirm-new-password">Confirme a nova senha</Label>
                  <Input
                    id="confirm-new-password"
                    type="password"
                    autoComplete="new-password"
                    placeholder="Digite a senha novamente"
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    disabled={busy}
                    required
                  />
                </div>
                {error && (
                  <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
                    {error}
                  </p>
                )}
                <Button type="submit" variant="hot" size="lg" className="w-full" disabled={busy}>
                  {busy && <Loader2 className="animate-spin" />}
                  {busy ? "Salvando…" : "Salvar nova senha"}
                </Button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
