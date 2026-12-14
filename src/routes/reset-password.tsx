import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, CheckCircle2, KeyRound, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { NeonSpinner } from "@/components/ApiStatus";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { Button } from "@/components/ui/button";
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
          ? "A senha nova precisa ter pelo menos 6 caracteres."
          : "As duas senhas não estão iguais.",
      );
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) {
        setError(
          "Não deu para salvar a senha nova. Abra de novo o link do e-mail ou peça um link novo.",
        );
        return;
      }
      setState("done");
      toast.success("Senha nova salva!");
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
          <ArrowLeft className="h-4 w-4" /> Voltar para o app
        </Link>
        <div className="glow-frame rounded-2xl">
          <div className="glass-strong rounded-[calc(1rem-2px)] border-0 p-6 text-center sm:p-8">
            <img
              src="/brand/logo-horizontal.png"
              alt="Anime Rivals"
              width={681}
              height={160}
              className="mx-auto mb-6 h-10 w-auto"
            />
            <KeyRound className="mx-auto h-10 w-10 text-highlight" aria-hidden />
            <h1 className="mt-4 font-display text-2xl uppercase">
              Senha <span className="text-neon">nova</span>
            </h1>

            {state === "checking" && <NeonSpinner label="Conferindo seu link…" className="py-10" />}

            {state === "invalid" && (
              <div className="mt-5">
                <p className="text-sm text-muted-foreground">
                  Esse link não vale mais — ele expira rápido e só funciona uma vez. Peça um novo e
                  a gente manda na hora.
                </p>
                <Button asChild variant="hot" className="mt-5 w-full">
                  <Link to="/auth" search={{ modo: "recuperar" }}>
                    Pedir um link novo
                  </Link>
                </Button>
              </div>
            )}

            {state === "done" && (
              <div className="mt-5">
                <CheckCircle2 className="mx-auto h-10 w-10 text-tag-acclaim" aria-hidden />
                <p className="mt-3 text-sm text-muted-foreground">
                  Pronto! Sua senha foi trocada e você já está conectado.
                </p>
                <Button asChild variant="hot" className="mt-5 w-full">
                  <Link to="/" search={{}}>
                    Ir para o Anime Rivals
                  </Link>
                </Button>
              </div>
            )}

            {state === "ready" && (
              <form
                className="mt-6 space-y-4 text-left"
                onSubmit={(event) => void handleSubmit(event)}
              >
                <p className="text-sm text-muted-foreground">
                  Escolha uma senha nova para sua conta. Pelo menos 6 caracteres.
                </p>
                <div className="space-y-2">
                  <Label htmlFor="new-password">Senha nova</Label>
                  <PasswordInput
                    id="new-password"
                    autoComplete="new-password"
                    placeholder="Pelo menos 6 caracteres"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    disabled={busy}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="confirm-new-password">Repita a senha nova</Label>
                  <PasswordInput
                    id="confirm-new-password"
                    autoComplete="new-password"
                    placeholder="Só para garantir"
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    disabled={busy}
                    required
                  />
                </div>
                {error && (
                  <p
                    role="alert"
                    className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
                  >
                    {error}
                  </p>
                )}
                <Button type="submit" variant="hot" size="lg" className="w-full" disabled={busy}>
                  {busy && <Loader2 className="animate-spin" />}
                  {busy ? "Salvando…" : "Salvar senha nova"}
                </Button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
