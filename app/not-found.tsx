import Link from "next/link";
import { Frame } from "@/components/bits";
export default function NotFound() {
  return <div className="empty"><Frame /><h1>Page not found</h1><p>That company or page isn&apos;t on the board.</p><Link className="btn main" href="/operators"><Frame shadow />Browse jobs</Link></div>;
}
