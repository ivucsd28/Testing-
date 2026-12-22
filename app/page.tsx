import Link from "next/link";
import { getBoard } from "@/lib/board";
import { stamp } from "@/lib/format";

export const revalidate = 21600;

export default async function Home() {
  const { jobs, companies, refreshedAt } = await getBoard();
  const hiring = new Set(jobs.map((j) => j.companyId)).size;
  return (
    <div className="home">
      <h1>{jobs.length.toLocaleString("en-US")} open roles at {hiring} companies</h1>
      <p className="lede">What each startup builds, how it&apos;s funded, whether it went through Y Combinator, and the jobs it has open.</p>
      <div className="doors">
        <Link href="/operators"><h2>I&apos;m an operator</h2><p>Find a job at a startup. Fill a cart, apply, and follow each application from applied to work trial to success.</p><span>Browse jobs</span></Link>
        <Link href="/founders"><h2>I&apos;m a founder</h2><p>See {companies.length} companies with their funding and hiring. Follow the ones you care about and keep notes.</p><span>See companies</span></Link>
      </div>
      <p className="muted">Job lists checked {stamp(refreshedAt)}, San Diego time.</p>
    </div>
  );
}
