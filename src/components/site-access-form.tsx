"use client";
import { useState } from "react";

export function SiteAccessForm({ memberLogin = false }: { memberLogin?: boolean }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const response = await fetch("/api/site-access", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email, password }), signal: AbortSignal.timeout(15000) });
      if (response.ok) window.location.reload();
      else { const body = await response.json().catch(() => ({})); setError(body.detail ?? "Access was denied. Check your details and try again."); }
    } catch {
      setError("We could not connect. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }
  return <form onSubmit={submit} className="access-form">{memberLogin ? <label>Email<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required /></label> : null}<label>{memberLogin ? "Password" : "Site password"}<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" required /></label><button disabled={busy}>{busy ? "Checking…" : "Enter site"}</button>{error ? <p role="alert">{error}</p> : null}</form>;
}
