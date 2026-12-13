export type AuthMode = "login" | "signup" | "forgot";
export type AuthField = "email" | "username" | "password" | "confirmPassword";

export type AuthCredentials = {
  mode: AuthMode;
  email: string;
  username?: string;
  password?: string;
  confirmPassword?: string;
};

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Client-side checks mirrored by Supabase Auth; returns the field to highlight. */
export function validateAuth({
  mode,
  email,
  username = "",
  password = "",
  confirmPassword = "",
}: AuthCredentials): AuthField | null {
  if (!EMAIL_PATTERN.test(email.trim())) return "email";
  if (mode === "forgot") return null;
  if (mode === "signup" && !username.trim()) return "username";
  if (mode === "signup" && username.trim().length > 32) return "username";
  if (!password) return "password";
  if (mode === "signup" && password.length < 6) return "password";
  if (mode === "signup" && password !== confirmPassword) return "confirmPassword";
  return null;
}

export function validatePasswordReset(
  password: string,
  confirmPassword: string,
): "password" | "confirmPassword" | null {
  if (password.length < 6) return "password";
  if (password !== confirmPassword) return "confirmPassword";
  return null;
}
