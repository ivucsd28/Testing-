/** What the command prompt understands. Same idea as term.js on the SIC website: /help lists it all. */
export const SIC_SITE = "https://sic-website-v2.vercel.app";
export const CONTACT = "mailto:james@startupincubatorsd.com";
/** Sent on `window` when the prompt changes the filters in the address of the jobs page. */
export const FILTERS_CHANGED = "sic:filters";

const HELP = [
  "/jobs          every open role",
  "/jobs design   search the roles",
  "/internships   internships only",
  "/remote        remote roles",
  "/sandiego      roles near campus",
  "/cart          jobs you picked",
  "/applications  where each one stands",
  "/companies     funding and hiring",
  "/company NAME  one company",
  "/following     companies you follow",
  "/account       log in or out",
  "/home          back to the light",
  "/info          what SIC's pilot is",
  "/contact       email us",
  "/clear         clear the screen",
].join("\n");

const GO: Record<string, string> = {
  "/home": "/", "/exit": "/", "/cart": "/operators/cart", "/applications": "/operators/tracker", "/tracker": "/operators/tracker",
  "/operators": "/operators", "/internships": "/operators?level=Internship", "/remote": "/operators?place=remote", "/sandiego": "/operators?place=sd", "/yc": "/operators?yc=true",
  "/companies": "/founders", "/founders": "/founders", "/following": "/founders/following", "/account": "/account", "/login": "/account",
  "/info": `${SIC_SITE}/info`, "/apply": `${SIC_SITE}/apply`, "/contact": CONTACT,
};

export type Reply = { say: string[]; go?: string; clear?: boolean };
const flat = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const open = (go: string, name = go): Reply => ({ say: [`opening ${name.replace(/^mailto:|^https:\/\//, "")} ...`], go });

/** `companies` is [id, name] pairs. Words that aren't a command search the jobs. */
export function runCommand(raw: string, companies: [string, string][]): Reply {
  const text = raw.trim();
  const [first = "", ...rest] = text.split(/\s+/);
  const cmd = (first.startsWith("/") ? first : `/${first}`).toLowerCase();
  const arg = rest.join(" ");
  const find = (words: string) => {
    const q = flat(words);
    return q ? companies.find(([, n]) => flat(n) === q) ?? companies.find(([, n]) => flat(n).startsWith(q)) : undefined;
  };
  const search = (words: string) => open(`/operators?q=${encodeURIComponent(words)}`, `jobs matching "${words}"`);

  if (cmd === "/company") {
    const hit = find(arg);
    if (hit) return open(`/companies/${hit[0]}`, hit[1]);
    return { say: [arg ? `no company called ${arg}.` : "which one? try /company corgi", "/companies lists them all."] };
  }
  if (cmd === "/jobs" || cmd === "/search" || cmd === "/talent") return arg ? search(arg) : open("/operators", "/jobs");
  // "remote sales" is a search; "remote" and "/remote" are the command.
  if (!arg || first.startsWith("/")) {
    if (cmd === "/help") return { say: [HELP] };
    if (cmd === "/clear") return { say: [], clear: true };
    if (cmd === "/goal") return { say: ["don't stop until you've escaped."] };
    if (Object.hasOwn(GO, cmd)) return open(GO[cmd], /^\/[a-z]/.test(GO[cmd]) || GO[cmd] === "/" ? cmd : GO[cmd]);
  }
  const named = find(text);
  if (named && flat(named[1]) === flat(text)) return open(`/companies/${named[0]}`, named[1]);
  if (first.startsWith("/")) return { say: [`unknown command: ${text}`, "try /help"] };
  return search(text);
}
