import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { KeyRound, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Nova senha — Anime Rivals" },
      { name: "description", content: "Crie uma nova senha para sua conta do Anime Rivals." },
      { property: "og:title", content: "Nova senha — Anime Rivals" },
      {
        property: "og:description",
        content: "Crie uma nova senha para sua conta do Anime Rivals.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [hasSession, setHasSession] = useState<boolean | null>(null);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  // The email link signs the user in with a recovery session (type=recovery in the URL).
  useEffect(() => {
    const isRecovery = window.location.hash.includes("type=recovery");
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" || session) setHasSession(true);
    });
    void supabase.auth.getSession().then(({ data }) => {
      // No session yet but a recovery link: wait for PASSWORD_RECOVERY.
      if (data.session) setHasSession(true);
      else if (!isRecovery) setHasSession(false);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) {
      toast.error("Não deu para trocar a senha. Peça um novo link.");
      return;
    }
    toast.success("Senha trocada! Bora pro ranking.");
    void navigate({ to: "/", search: {}, replace: true });
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="glass-strong w-full max-w-md rounded-2xl p-6 shadow-neon sm:p-8">
        <h1 className="font-display text-2xl uppercase">
          Nova <span className="text-neon">senha</span>
        </h1>
        {hasSession === false ? (
          <div className="mt-4 space-y-3 text-sm text-muted-foreground">
            <p>Esse link expirou ou já foi usado.</p>
            <Button asChild variant="hot">
              <Link to="/auth">Pedir um novo link</Link>
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-4">
            <div className="grid gap-1.5">
              <Label htmlFor="new-password">Nova senha</Label>
              <Input
                id="new-password"
                type="password"
                autoComplete="new-password"
                minLength={6}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="glass"
              />
            </div>
            <Button type="submit" variant="hot" disabled={busy || hasSession === null}>
              {busy ? <Loader2 className="animate-spin" /> : <KeyRound />} Salvar nova senha
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
