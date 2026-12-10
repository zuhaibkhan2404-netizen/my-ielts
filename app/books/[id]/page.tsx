import Link from "next/link";
import { notFound } from "next/navigation";
import { StartButton } from "@/components/Actions";
import { currentUser } from "@/lib/auth";
import { history, publishedModules } from "@/lib/data";
import { overallBand } from "@/lib/score";
import { cap, MODULES } from "@/lib/types";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  const id = Number((await params).id);
  const [all, attempts] = await Promise.all([publishedModules(), history(user.id)]);
  const modules = all.filter((m) => m.book_id === id);
  if (!modules.length) notFound();
  return (
    <>
      <h1>{modules[0].book_title}</h1>
      {[...new Set(modules.map((m) => m.number))].map((n) => {
        const rows = MODULES.map((name) => {
          const m = modules.find((x) => x.number === n && x.module === name);
          const mine = m ? attempts.filter((a) => a.module_id === m.id) : [];
          return { name, m, open: mine.find((a) => a.status !== "completed"), last: mine.find((a) => a.status === "completed") };
        });
        const overall = overallBand(rows.map((r) => r.last?.band));
        return (
          <section key={n} className="card">
            <h2>Test {n}</h2>
            <p>Full mock overall band: <b>{overall ?? "Pending"}</b></p>
            <div className="grid">
              {rows.map(({ name, m, open, last }) => (
                <div key={name} className="module">
                  <h3>{cap(name)}</h3>
                  <p className="muted">{m ? m.topic : "Not available yet"}</p>
                  <p><span className="tag">{open ? (open.status === "in_progress" ? "In progress" : open.status === "failed" ? "Marking failed" : "Marking") : last ? `Band ${last.band}` : m ? "Not started" : "Pending"}</span></p>
                  {m && (open ? <Link className="btn" href={`/attempt/${open.id}`}>Continue</Link> : <StartButton moduleId={m.id} label={last ? "Retake" : "Start"} />)}
                  {last && <p><Link href={`/attempt/${last.id}`}>View result</Link></p>}
                </div>
              ))}
            </div>
          </section>
        );
      })}
    </>
  );
}
