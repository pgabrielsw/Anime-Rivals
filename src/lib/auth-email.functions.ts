import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

/**
 * Password-reset request: generates the recovery link on the server and
 * delivers it via Resend (see `@/lib/password-reset-email.server`).
 *
 * The origin is derived from the incoming request URL — never trusted from
 * the client — so a forged call cannot point recovery links at another site.
 * Always resolves `{ ok: true }` for well-formed input: whether the account
 * exists is never revealed to the caller.
 */
export const requestPasswordReset = createServerFn({ method: "POST" })
  .validator((data: unknown) =>
    z.object({ email: z.string().trim().toLowerCase().email().max(254) }).parse(data),
  )
  .handler(async ({ data }) => {
    try {
      const [{ getRequestUrl }, { requestPasswordResetEmail }] = await Promise.all([
        import("@tanstack/react-start/server"),
        import("@/lib/password-reset-email.server"),
      ]);
      await requestPasswordResetEmail(data.email, getRequestUrl().origin);
    } catch (error) {
      console.error("[password-reset] erro inesperado ao processar o pedido:", error);
    }
    return { ok: true as const };
  });
