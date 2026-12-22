"use client";
import { Frame } from "@/components/bits";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return <div className="empty"><Frame /><h1>This page didn&apos;t load</h1><p>Your saved jobs are safe. Try loading it again.</p><button type="button" className="btn main" onClick={reset}><Frame shadow />Try again</button></div>;
}
