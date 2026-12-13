import { describe, expect, it } from "vitest";

import { validateAuth, validatePasswordReset } from "@/lib/auth-validation";

const valid = {
  email: "otaku@example.com",
  username: "Pablo",
  password: "senha-segura",
  confirmPassword: "senha-segura",
};

describe("Email/password authentication", () => {
  it("requires a valid email for every auth mode", () => {
    expect(validateAuth({ ...valid, mode: "login", email: "invalido" })).toBe("email");
    expect(validateAuth({ ...valid, mode: "forgot", email: "" })).toBe("email");
  });

  it("allows login with registered email and any non-empty password", () => {
    expect(validateAuth({ ...valid, mode: "login", password: "123" })).toBeNull();
    expect(validateAuth({ ...valid, mode: "login", password: "" })).toBe("password");
  });

  it("requires a username of at most 32 characters at signup", () => {
    expect(validateAuth({ ...valid, mode: "signup", username: " " })).toBe("username");
    expect(validateAuth({ ...valid, mode: "signup", username: "a".repeat(33) })).toBe("username");
    expect(validateAuth({ ...valid, mode: "signup", username: "a".repeat(32) })).toBeNull();
  });

  it("requires at least 6 password characters at signup", () => {
    expect(
      validateAuth({ ...valid, mode: "signup", password: "12345", confirmPassword: "12345" }),
    ).toBe("password");
    expect(validateAuth({ ...valid, mode: "signup" })).toBeNull();
  });

  it("requires matching password confirmation at signup", () => {
    expect(validateAuth({ ...valid, mode: "signup", confirmPassword: "outra-senha" })).toBe(
      "confirmPassword",
    );
  });

  it("only asks for an email when recovering a password", () => {
    expect(
      validateAuth({ mode: "forgot", email: valid.email, password: "", username: "" }),
    ).toBeNull();
  });
});

describe("Password reset", () => {
  it("requires six characters and a matching confirmation", () => {
    expect(validatePasswordReset("12345", "12345")).toBe("password");
    expect(validatePasswordReset("123456", "diferente")).toBe("confirmPassword");
    expect(validatePasswordReset("123456", "123456")).toBeNull();
  });
});
