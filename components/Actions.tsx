"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client";

/** A button that calls an API, then refreshes or navigates. */
export function ApiButton({ url, body, children, busyText = "Please wait…", className = "btn", then }: { url: string; body?: object; children: React.ReactNode; busyText?: string; className?: string; then?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function run() {
    setBusy(true); setError("");
    try {
      await api(url, body);
      if (then) location.assign(then);
      else router.refresh();
    } catch (e) { setError((e as Error).message); }
    setBusy(false);
  }
  return (
    <>
      <button className={className} disabled={busy} onClick={run}>{busy ? busyText : children}</button>
      {error && <span className="error"> {error}</span>}
    </>
  );
}

export function StartButton({ moduleId, label }: { moduleId: number; label: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <>
      <button className="btn" disabled={busy} onClick={async () => {
        setBusy(true);
        try { location.assign(`/attempt/${(await api<{ id: number }>("/api/attempts", { moduleId })).id}`); }
        catch (e) { setError((e as Error).message); setBusy(false); }
      }}>{label}</button>
      {error && <span className="error"> {error}</span>}
    </>
  );
}

export function LoginForm({ needsCode }: { needsCode: boolean }) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      await api("/api/auth", { action: mode, ...Object.fromEntries(new FormData(e.currentTarget)) });
      location.assign("/");
    } catch (err) { setError((err as Error).message); setBusy(false); }
  }
  return (
    <form className="card intro form" onSubmit={submit}>
      <h1>{mode === "login" ? "Sign in" : "Create your account"}</h1>
      {mode === "register" && <label>Name<input name="name" required maxLength={80} /></label>}
      <label>Email<input name="email" type="email" required /></label>
      <label>Password<input name="password" type="password" required minLength={mode === "register" ? 8 : 1} /></label>
      {mode === "register" && needsCode && <label>Sign-up code<input name="code" required /></label>}
      {error && <p className="error">{error}</p>}
      <button className="btn" disabled={busy}>{mode === "login" ? "Sign in" : "Create account"}</button>
      <button type="button" className="link" onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }}>
        {mode === "login" ? "New here? Create an account" : "Already have an account? Sign in"}
      </button>
    </form>
  );
}
