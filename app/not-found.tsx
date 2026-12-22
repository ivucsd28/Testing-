import Link from "next/link";
export default function NotFound() {
  return <div className="empty"><h1>Page not found</h1><p>That company or page isn&apos;t on the board.</p><Link className="btn main" href="/operators">Browse jobs</Link></div>;
}
