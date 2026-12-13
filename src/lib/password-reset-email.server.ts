import { EMAIL_PATTERN } from "@/lib/auth-validation";

/**
 * Password-reset e-mails are sent by THIS server code through Resend — not by
 * Supabase Auth's built-in SMTP. On Lovable Cloud (free plan) the Auth server
 * belongs to Lovable, its default SMTP only delivers to team addresses, and
 * there is no dashboard/API access to configure a custom SMTP there.
 *
 * Flow: `auth.admin.generateLink` creates a recovery link WITHOUT sending any
 * e-mail; we deliver that link ourselves via Resend. The link still carries
 * Supabase's own token/expiry, and the existing /reset-password page handles
 * the rest. Never call `resetPasswordForEmail` for this flow.
 *
 * Server-only module (`.server.ts`): never import it from client code.
 * Requires the `RESEND_API_KEY` secret in the Lovable/server environment and
 * a Resend-verified sending domain (see `RESEND_FROM_EMAIL`).
 */

const RESEND_ENDPOINT = "https://api.resend.com/emails";
const DEFAULT_FROM = "Anime Rivals <no-reply@pgabriel.com.br>";
const COOLDOWN_MS = 60_000;

// Warm-instance cooldown per e-mail. Serverless instances are ephemeral, so
// this is a speed bump against accidental double-submits, not a hard quota —
// Resend/Supabase limits still apply underneath.
const lastSentAt = new Map<string, number>();

export type PasswordResetEmail = {
  from: string;
  to: string;
  subject: string;
  html: string;
  text: string;
};

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

export function buildPasswordResetEmail(args: {
  to: string;
  actionLink: string;
  from?: string | undefined;
}): PasswordResetEmail {
  const { to, actionLink } = args;
  const from = args.from?.trim() || DEFAULT_FROM;
  const href = escapeHtml(actionLink);

  const html = `<!doctype html>
<html lang="pt-BR">
<body style="margin:0;padding:24px;background:#ffffff;font-family:Arial,Helvetica,sans-serif;color:#171321;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;margin:0 auto;background:#14101d;border-radius:16px;padding:32px 28px;">
    <tr><td>
      <p style="margin:0 0 8px;font-size:11px;letter-spacing:0.3em;text-transform:uppercase;color:#9be15d;">Anime Rivals</p>
      <h1 style="margin:0 0 12px;font-size:24px;color:#ffffff;">Redefina sua senha</h1>
      <p style="margin:0 0 20px;font-size:15px;line-height:1.55;color:#d8d2e6;">Você pediu para redefinir a senha da sua conta. Clique no botão abaixo para escolher uma nova senha. Se você não fez esse pedido, ignore este e-mail — nada será alterado.</p>
      <p style="margin:0 0 20px;"><a href="${href}" style="display:inline-block;background:#9be15d;color:#14101d;text-decoration:none;font-weight:bold;padding:12px 22px;border-radius:999px;">Redefinir minha senha</a></p>
      <p style="margin:0;font-size:13px;line-height:1.5;color:#a79fc0;">O botão não funcionou? Copie este endereço no navegador:<br><a href="${href}" style="color:#9be15d;word-break:break-all;">${href}</a></p>
    </td></tr>
  </table>
</body>
</html>`;

  const text = [
    "Redefina sua senha — Anime Rivals",
    "",
    "Você pediu para redefinir a senha da sua conta. Abra o link abaixo para escolher uma nova senha:",
    "",
    actionLink,
    "",
    "Se você não fez esse pedido, ignore este e-mail — nada será alterado.",
  ].join("\n");

  return {
    from,
    to,
    subject: "Redefina sua senha — Anime Rivals",
    html,
    text,
  };
}

function pruneCooldowns(now: number) {
  if (lastSentAt.size < 1000) return;
  for (const [email, at] of lastSentAt) {
    if (now - at >= COOLDOWN_MS) lastSentAt.delete(email);
  }
}

/**
 * Sends a recovery link to `email` if (and only if) an account exists.
 * Always resolves — callers must answer with a generic message so the
 * response never reveals whether the e-mail is registered.
 */
export async function requestPasswordResetEmail(
  emailRaw: string,
  origin: string,
): Promise<{ sent: boolean }> {
  const email = emailRaw.trim().toLowerCase();
  if (!EMAIL_PATTERN.test(email)) return { sent: false };

  const apiKey = process.env["RESEND_API_KEY"]?.trim();
  if (!apiKey) {
    console.error(
      "[password-reset] RESEND_API_KEY não configurada no servidor; e-mail não enviado.",
    );
    return { sent: false };
  }

  const now = Date.now();
  pruneCooldowns(now);
  const last = lastSentAt.get(email);
  if (last !== undefined && now - last < COOLDOWN_MS) return { sent: false };

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const redirectTo = `${origin}/reset-password`;
  const { data, error } = await supabaseAdmin.auth.admin.generateLink({
    type: "recovery",
    email,
    options: { redirectTo },
  });

  const actionLink = data?.properties?.action_link;
  if (error || !actionLink) {
    // Includes "user not found" — deliberately indistinguishable from outside.
    console.error("[password-reset] generateLink falhou:", error?.message ?? "sem link");
    return { sent: false };
  }

  lastSentAt.set(email, now);

  const message = buildPasswordResetEmail({
    to: email,
    actionLink,
    from: process.env["RESEND_FROM_EMAIL"],
  });

  const response = await fetch(RESEND_ENDPOINT, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(message),
  });

  if (!response.ok) {
    console.error(
      "[password-reset] Resend recusou o envio:",
      response.status,
      (await response.text().catch(() => "")).slice(0, 300),
    );
    return { sent: false };
  }

  return { sent: true };
}
