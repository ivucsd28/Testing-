"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CONTACT, SIC_SITE } from "@/lib/commands";
import { Frame } from "./bits";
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
  const page = path === "/" ? "home" : { "/operators": "jobs", "/operators/cart": "cart", "/operators/tracker": "applications", "/founders": "companies", "/founders/following": "following" }[path] ?? path.split("/").at(-1);
  const tab = (href: string, label: string) => (
    <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>{label}{ready && counts[href] ? <span className="n"> {counts[href]}</span> : null}</Link>
  );
  return (
    <>
      <div className="bar">
        <div className="bar-row"><span aria-hidden="true">o o o</span><Link href="/" aria-label="SIC startup jobs, home">sic -- ~/startup-jobs -- {page}</Link></div>
        <div className="rule" aria-hidden="true" />
      </div>
      {path !== "/" && <div className="light" aria-hidden="true" />}
      {path !== "/" && (
        <header className="nav">
          <div className="wrap nav-row">
            <nav aria-label="Dashboards">
              <Link className="btn" href="/operators" aria-current={side === "operators" ? "true" : undefined}>Operators</Link>
              <Link className="btn" href="/founders" aria-current={side === "founders" ? "true" : undefined}>Founders</Link>
            </nav>
            {side && <nav className="tabs" aria-label={side === "operators" ? "Operator pages" : "Founder pages"}>{TABS[side].map(([href, label]) => tab(href, label))}</nav>}
            <div className="nav-end">
              {side !== "operators" && <Link className="btn" href="/operators/cart">Cart{ready && cart.length > 0 && <span className="n">&nbsp;{cart.length}</span>}</Link>}
              <Link className="btn" href="/account"><span className="who">{account ? account.username : "Log in"}</span></Link>
            </div>
          </div>
        </header>
      )}
    </>
  );
}

export function Footer() {
  const { account } = useStore();
  return (
    <footer className="foot">
      <div className="rule" aria-hidden="true" />
      <div className="foot-row">
        <span>(c) 2026 Startup Incubator Club</span>
        <nav aria-label="Site">
          <a className="btn" href={CONTACT}>Contact</a><a className="btn" href={`${SIC_SITE}/info`}>Info</a><a className="btn" href="/api/data">Data</a>
          <Link className="btn" href="/account">{account ? "Account" : "Log in"}</Link>
        </nav>
      </div>
    </footer>
  );
}

export function Notices() {
  const { toast, dismissToast, saveError } = useStore();
  return (
    <>
      {saveError && <p className="save-error" role="alert">{saveError}</p>}
      <div className="toast-area" role="status">
        {toast && (
          <div className="toast" key={toast.id}><Frame />
            <span>{toast.text}</span>
            {toast.undo && <button type="button" className="btn in" onClick={() => { toast.undo!(); dismissToast(); }}>Undo</button>}
          </div>
        )}
      </div>
    </>
  );
}
