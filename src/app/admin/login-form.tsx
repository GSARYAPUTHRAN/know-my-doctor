"use client";

import { useActionState } from "react";
import { login } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, undefined);
  return (
    <form action={action} className="login">
      <h1>Team sign-in</h1>
      <p style={{ color: "var(--color-muted)" }}>For the people who send invite links and check registrations.</p>
      <label className="field">
        <span>Password</span>
        <input className="input" type="password" name="password" required autoFocus aria-invalid={!!state?.error} autoComplete="current-password" />
      </label>
      {state?.error && <p className="error-text" role="alert">{state.error}</p>}
      <button className="btn" disabled={pending} data-busy={pending}>{pending ? "Signing in…" : "Sign in"}</button>
    </form>
  );
}
