import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { QTYPES } from "@/lib/types";

export default async function Page() {
  await requireUser();
  return (
    <>
      <h1>Drills by question type</h1>
      <p className="muted">Untimed practice on one weak area, using the published reading tests. Drills are not saved to your results.</p>
      <div className="grid">{Object.entries(QTYPES).map(([type, name]) => <Link key={type} href={`/drills/${type}`} className="card tile"><h2>{name}</h2><span>Practise →</span></Link>)}</div>
    </>
  );
}
