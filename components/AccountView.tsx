"use client";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Frame } from "./bits";
import { useStore } from "./Store";

export function AccountView() {
  const { ready, account, authenticate, signOut, deleteAccount, cart, tracked, state } = useStore();
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true); setError(null);
    try { await fn(); } catch (err) { setError((err as Error).message); } finally { setBusy(false); }
  };
  if (!ready) return <p className="muted">Checking whether you&apos;re logged in.</p>;
  const follows = Object.values(state.follows).filter((f) => f.on).length;

  if (account) {
    return (
      <div className="panel"><Frame />
        <h1>{account.username}</h1>
        <p>{cart.length} in your cart, {tracked.length} {tracked.length === 1 ? "application" : "applications"}, {follows} {follows === 1 ? "company" : "companies"} followed. Saved to your account.</p>
        {error && <p className="error" role="alert">{error}</p>}
        <button type="button" className="btn" disabled={busy} onClick={() => run(signOut)}>Log out</button>
        <div className="rule" aria-hidden="true" />
        {confirming ? (
          <><p>This deletes your cart, applications, notes and followed companies for good.</p>
            <div className="row"><button type="button" className="btn danger" disabled={busy} onClick={() => run(async () => { await deleteAccount(); setConfirming(false); })}>Delete my account</button><button type="button" className="btn" onClick={() => setConfirming(false)}>Keep it</button></div></>
        ) : <button type="button" className="link" onClick={() => setConfirming(true)}>Delete account</button>}
      </div>
    );
  }
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    void run(async () => { const who = await authenticate(mode, body); router.push(`/${who.home}`); });
  };
  const anything = cart.length + tracked.length + follows;
  return (
    <div className="panel"><Frame />
      <h1>{mode === "login" ? "Log in" : "Create an account"}</h1>
      <p>An account keeps your cart, applications and followed companies on every device.{anything > 0 && " What you've saved in this browser moves into it."}</p>
      <form onSubmit={submit}>
        <label className="field"><span>Username</span><input name="username" autoComplete="username" autoCapitalize="none" spellCheck={false} required minLength={3} maxLength={30} /></label>
        <label className="field"><span>Password</span><input name="password" type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} required minLength={mode === "signup" ? 10 : 1} maxLength={200} /></label>
        {mode === "signup" && (
          <>
            <p className="hint">At least 10 characters. Passwords can&apos;t be reset yet, so save it in a password manager.</p>
            <fieldset><legend>I&apos;m here as</legend>
              <label className="tick"><input type="radio" name="home" value="operators" defaultChecked /><span /> An operator looking for a job</label>
              <label className="tick"><input type="radio" name="home" value="founders" /><span /> A founder following companies</label>
            </fieldset>
          </>
        )}
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn main" disabled={busy}><Frame shadow />{mode === "login" ? "Log in" : "Create account"}</button>
      </form>
      <button type="button" className="link" onClick={() => { setMode(mode === "login" ? "signup" : "login"); setError(null); }}>
        {mode === "login" ? "New here? Create an account" : "Already have an account? Log in"}
      </button>
    </div>
  );
}
