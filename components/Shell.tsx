"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useStore } from "./Store";

const TABS = {
  operators: [["/operators", "Jobs"], ["/operators/cart", "Cart"], ["/operators/tracker", "Applications"]],
  founders: [["/founders", "Companies"], ["/founders/following", "Following"]],
} as const;

export function Header() {
  const path = usePathname();
  const { cart, tracked, state, account, ready } = useStore();
  const side = path.startsWith("/operators") ? "operators" : path.startsWith("/founders") ? "founders" : null;
  const counts: Record<string, number> = {
    "/operators/cart": cart.length, "/operators/tracker": tracked.length,
    "/founders/following": Object.values(state.follows).filter((f) => f.on).length,
  };
  return (
    <header className="top">
      <div className="wrap top-row">
        <Link href="/" className="brand">SIC <span>startup jobs</span></Link>
        <nav className="switch" aria-label="Dashboards">
          <Link href="/operators" aria-current={side === "operators" ? "true" : undefined}>Operators</Link>
          <Link href="/founders" aria-current={side === "founders" ? "true" : undefined}>Founders</Link>
        </nav>
        <div className="top-end">
          <Link href="/operators/cart" className="cart-link" aria-label={`Cart, ${cart.length} jobs`}>
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M3 4h2.2l2.3 11.2h10.4L20.5 7.5H6" /><circle cx="9" cy="19.5" r="1.4" /><circle cx="16.5" cy="19.5" r="1.4" />
            </svg>
            {ready && cart.length > 0 && <b>{cart.length}</b>}
          </Link>
          <Link href="/account" className="who">{account ? account.username : "Sign in"}</Link>
        </div>
      </div>
      {side && (
        <nav className="wrap tabs" aria-label={side === "operators" ? "Operator pages" : "Founder pages"}>
          {TABS[side].map(([href, label]) => (
            <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>
              {label}{ready && counts[href] ? <span className="n">{counts[href]}</span> : null}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}

export function Notices() {
  const { toast, dismissToast, saveError } = useStore();
  return (
    <>
      {saveError && <p className="save-error" role="alert">{saveError}</p>}
      <div className="toast-area" role="status">
        {toast && (
          <div className="toast" key={toast.id}>
            <span>{toast.text}</span>
            {toast.undo && <button type="button" onClick={() => { toast.undo!(); dismissToast(); }}>Undo</button>}
          </div>
        )}
      </div>
    </>
  );
}
