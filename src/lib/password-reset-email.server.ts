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

export const PASSWORD_RESET_SUBJECT = "Seu link para redefinir a senha do Anime Rivals";

/**
 * Same layout and wording as `supabase/templates/recovery.html`, so every
 * e-mail the app sends looks and sounds the same.
 */
export function buildPasswordResetEmail(args: {
  to: string;
  actionLink: string;
  from?: string | undefined;
  /** Site origin used to load the logo; without it the header falls back to text. */
  assetsOrigin?: string | undefined;
}): PasswordResetEmail {
  const { to, actionLink } = args;
  const from = args.from?.trim() || DEFAULT_FROM;
  const href = escapeHtml(actionLink);
  const email = escapeHtml(to);
  const logo = args.assetsOrigin
    ? `<p style="margin:0 0 24px;"><img src="${escapeHtml(args.assetsOrigin)}/brand/email-logo.png" width="240" height="61" alt="Anime Rivals" style="display:block;border:0;outline:none;text-decoration:none;"></p>`
    : `<p style="margin:0 0 24px;font-size:13px;font-weight:bold;letter-spacing:0.25em;text-transform:uppercase;color:#ffffff;">Anime <span style="color:#d9252b;">Rivals</span></p>`;

  const p = (text: string) =>
    `<p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#d6d9e0;">${text}</p>`;
  const small = (text: string) =>
    `<p style="margin:0 0 12px;font-size:14px;line-height:1.6;color:#9aa1ad;">${text}</p>`;

  const html = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark light">
<meta name="supported-color-schemes" content="dark light">
<title>Redefinir sua senha</title>
</head>
<body style="margin:0;padding:0;background:#07090d;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">Use o link para criar uma senha nova. Ele expira em pouco tempo.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#07090d;">
<tr><td align="center" style="padding:32px 16px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#0c0f16;border:1px solid #1e2430;border-radius:16px;font-family:Arial,Helvetica,sans-serif;">
    <tr><td style="height:4px;background:#d9252b;border-radius:16px 16px 0 0;font-size:0;line-height:0;">&nbsp;</td></tr>
    <tr><td style="padding:32px 32px 8px;">
      ${logo}
      <h1 style="margin:0 0 16px;font-size:24px;line-height:1.3;color:#ffffff;">Vamos criar uma senha nova?</h1>
      ${p(`Recebemos um pedido para redefinir a senha da conta ${email} no Anime Rivals.`)}
      ${p("É só clicar no botão e escolher a nova:")}
      <table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 24px;"><tr><td style="border-radius:999px;background:#d9252b;">
        <a href="${href}" style="display:inline-block;padding:14px 28px;font-size:15px;font-weight:bold;color:#ffffff;text-decoration:none;border-radius:999px;">Redefinir minha senha</a>
      </td></tr></table>
      ${small("Por segurança, o link expira em pouco tempo e só funciona uma vez.")}
      ${small("Não pediu isso? Pode ignorar este e-mail — sua senha continua a mesma.")}
      <p style="margin:24px 0 0;font-size:15px;line-height:1.6;color:#d6d9e0;">Até a próxima rodada,<br>Equipe Anime Rivals</p>
    </td></tr>
    <tr><td style="padding:24px 32px 32px;">
      <p style="margin:0;padding-top:20px;border-top:1px solid #1e2430;font-size:12px;line-height:1.6;color:#7b8290;">O botão não funcionou? Copie e cole este endereço no navegador:<br><a href="${href}" style="color:#ff6b6b;word-break:break-all;">${href}</a></p>
      <p style="margin:12px 0 0;font-size:12px;line-height:1.6;color:#7b8290;">Você recebeu este e-mail porque alguém pediu para redefinir a senha de ${email} no Anime Rivals.</p>
      <p style="margin:12px 0 0;font-size:12px;line-height:1.6;color:#7b8290;">Anime Rivals · Desenvolvido por <a href="https://www.linkedin.com/in/pgabrielsw" style="color:#9aa1ad;text-decoration:underline;">Pablo Gabriel</a></p>
    </td></tr>
  </table>
</td></tr>
</table>
</body>
</html>`;

  const text = [
    "Vamos criar uma senha nova?",
    "",
    `Recebemos um pedido para redefinir a senha da conta ${to} no Anime Rivals.`,
    "É só abrir o link abaixo e escolher a nova:",
    "",
    actionLink,
    "",
    "Por segurança, o link expira em pouco tempo e só funciona uma vez.",
    "Não pediu isso? Pode ignorar este e-mail — sua senha continua a mesma.",
    "",
    "Até a próxima rodada,",
    "Equipe Anime Rivals",
    "",
    "Anime Rivals · Desenvolvido por Pablo Gabriel — https://www.linkedin.com/in/pgabrielsw",
  ].join("\n");

  return {
    from,
    to,
    subject: PASSWORD_RESET_SUBJECT,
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
    assetsOrigin: origin,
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
