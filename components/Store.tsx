"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { emptyState, mergeState, STAGE_LABEL, stateSchema, type Item, type SavedState, type Stage } from "@/lib/state";
import type { Job } from "@/lib/types";

type Account = { username: string; home: "operators" | "founders" };
type Toast = { id: number; text: string; undo?: () => void };
type StoreValue = {
  /** False until saved jobs have been read, so pages don't flash an empty cart. */
  ready: boolean; account: Account | null; state: SavedState; saveError: string | null;
  cart: [string, Item][]; tracked: [string, Item][];
  addToCart: (job: Job, company: string) => void;
  setStage: (ids: string[], stage: Stage | null, quiet?: boolean) => void;
  patchItem: (id: string, patch: Partial<Pick<Item, "note" | "nextStep" | "nextDate">>) => void;
  setFollow: (companyId: string, on: boolean, note?: string) => void;
  authenticate: (mode: "login" | "signup", body: Record<string, string>) => Promise<Account>;
  signOut: () => Promise<void>; deleteAccount: () => Promise<void>;
  toast: Toast | null; dismissToast: () => void;
};

const Ctx = createContext<StoreValue | null>(null);
export const useStore = () => {
  const v = useContext(Ctx);
  if (!v) throw new Error("useStore needs StoreProvider");
  return v;
};

const GUEST = "sic-jobs:guest";
const pendingKey = (u: string) => `sic-jobs:unsaved:${u}`;
function readLocal(key: string): SavedState | null {
  try {
    const parsed = stateSchema.safeParse(JSON.parse(localStorage.getItem(key) ?? "null"));
    return parsed.success ? parsed.data : null;
  } catch { return null; }
}
function writeLocal(key: string, state: SavedState | null) {
  try {
    if (state) localStorage.setItem(key, JSON.stringify(state));
    else localStorage.removeItem(key);
  } catch { /* storage is off (private window): the cart lasts until the tab closes */ }
}
async function call<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { ...init, headers: { "content-type": "application/json" } });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error ?? "Something went wrong. Try again.");
  return body as T;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [account, setAccount] = useState<Account | null>(null);
  const [state, setState] = useState<SavedState>(emptyState);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const [dirty, setDirty] = useState(0);
  const latest = useRef(state);
  latest.current = state;

  const enter = useCallback((who: Account, saved: SavedState) => {
    const waiting = mergeState(readLocal(GUEST) ?? emptyState(), readLocal(pendingKey(who.username)) ?? emptyState());
    setAccount(who);
    setState(mergeState(saved, waiting));
    if (Object.keys(waiting.items).length + Object.keys(waiting.follows).length) {
      writeLocal(pendingKey(who.username), waiting);
      setDirty((n) => n + 1);
    }
    writeLocal(GUEST, null);
  }, []);

  useEffect(() => {
    call<{ account: Account | null; state?: SavedState }>("/api/state")
      .then((r) => (r.account ? enter(r.account, r.state!) : setState(readLocal(GUEST) ?? emptyState())))
      .catch(() => setState(readLocal(GUEST) ?? emptyState()))
      .finally(() => setReady(true));
  }, [enter]);

  // Guests save to this browser. Accounts save to the server shortly after the last change.
  useEffect(() => {
    if (!dirty) return;
    if (!account) { writeLocal(GUEST, latest.current); return; }
    writeLocal(pendingKey(account.username), latest.current);
    let live = true;
    let retry: ReturnType<typeof setTimeout>;
    const save = async () => {
      const sent = latest.current;
      try {
        const r = await call<{ state: SavedState }>("/api/state", { method: "PUT", body: JSON.stringify(sent) });
        if (!live) return;
        setSaveError(null);
        writeLocal(pendingKey(account.username), null);
        setState((s) => mergeState(r.state, s));
      } catch (err) {
        if (!live) return;
        setSaveError(err instanceof TypeError ? "You're offline. Changes are kept in this browser and will save when you reconnect." : (err as Error).message);
        retry = setTimeout(save, 20_000);
      }
    };
    const timer = setTimeout(save, 1200);
    return () => { live = false; clearTimeout(timer); clearTimeout(retry); };
  }, [dirty, account]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(t);
  }, [toast]);

  const edit = useCallback((fn: (s: SavedState, now: string) => SavedState) => {
    setState((s) => fn(s, new Date().toISOString()));
    setDirty((n) => n + 1);
  }, []);
  const say = useCallback((text: string, undo?: () => void) => setToast({ id: Date.now(), text, undo }), []);

  const setStage = useCallback((ids: string[], stage: Stage | null, quiet = false) => {
    const before = ids.map((id) => [id, latest.current.items[id]] as const).filter(([, it]) => it);
    edit((s, now) => {
      const items = { ...s.items };
      for (const id of ids) {
        const it = items[id];
        if (!it || it.stage === stage) continue;
        items[id] = { ...it, stage, updatedAt: now, history: stage ? [...it.history, { stage, at: now }].slice(-60) : it.history };
      }
      return { ...s, items };
    });
    if (quiet) return;
    const what = ids.length === 1 ? before[0]?.[1].title ?? "Job" : `${ids.length} jobs`;
    say(stage === null ? `Removed ${what}` : `${what}: ${STAGE_LABEL[stage].toLowerCase()}`, () => edit((s, now) => {
      const items = { ...s.items };
      for (const [id, it] of before) items[id] = { ...it, updatedAt: now };
      return { ...s, items };
    }));
  }, [edit, say]);

  const addToCart = useCallback((job: Job, company: string) => {
    edit((s, now) => {
      const old: Item | undefined = s.items[job.id];
      return { ...s, items: { ...s.items, [job.id]: {
        note: old?.note ?? "", nextStep: old?.nextStep ?? "", nextDate: old?.nextDate ?? "",
        stage: "cart", title: job.title, company, companyId: job.companyId, location: job.location, url: job.url, postedAt: job.postedAt,
        history: [...(old?.history ?? []), { stage: "cart" as const, at: now }].slice(-60), updatedAt: now,
      } } };
    });
    say(`Added to cart: ${job.title}`, () => setStage([job.id], null, true));
  }, [edit, say, setStage]);

  const patchItem = useCallback<StoreValue["patchItem"]>((id, patch) => edit((s, now) =>
    s.items[id] ? { ...s, items: { ...s.items, [id]: { ...s.items[id], ...patch, updatedAt: now } } } : s), [edit]);
  const setFollow = useCallback<StoreValue["setFollow"]>((id, on, note) => edit((s, now) => ({
    ...s, follows: { ...s.follows, [id]: { on, note: note ?? s.follows[id]?.note ?? "", updatedAt: now } },
  })), [edit]);

  const authenticate = useCallback<StoreValue["authenticate"]>(async (mode, body) => {
    const who = await call<Account>(`/api/auth/${mode}`, { method: "POST", body: JSON.stringify(body) });
    const r = await call<{ account: Account | null; state?: SavedState }>("/api/state");
    enter(who, r.state ?? emptyState());
    return who;
  }, [enter]);
  const leave = () => { setAccount(null); setState(emptyState()); setSaveError(null); };
  const signOut = useCallback(async () => {
    // Send anything the short save delay is still holding before the session ends.
    if (account && readLocal(pendingKey(account.username))) {
      await call("/api/state", { method: "PUT", body: JSON.stringify(latest.current) });
      writeLocal(pendingKey(account.username), null);
    }
    await call("/api/auth/logout", { method: "POST" });
    leave();
  }, [account]);
  const deleteAccount = useCallback(async () => {
    await call("/api/account", { method: "DELETE" });
    if (account) writeLocal(pendingKey(account.username), null);
    leave();
  }, [account]);

  const value = useMemo<StoreValue>(() => {
    const all = Object.entries(state.items).filter(([, it]) => it.stage !== null)
      .sort(([, a], [, b]) => (b.history.at(-1)?.at ?? "").localeCompare(a.history.at(-1)?.at ?? ""));
    return {
      ready, account, state, saveError, toast,
      cart: all.filter(([, it]) => it.stage === "cart"), tracked: all.filter(([, it]) => it.stage !== "cart"),
      addToCart, setStage, patchItem, setFollow, authenticate, signOut, deleteAccount, dismissToast: () => setToast(null),
    };
  }, [ready, account, state, saveError, toast, addToCart, setStage, patchItem, setFollow, authenticate, signOut, deleteAccount]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
