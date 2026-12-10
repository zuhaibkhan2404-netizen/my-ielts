import Link from "next/link";
import ProgressChart from "@/components/ProgressChart";
import { StartButton } from "@/components/Actions";
import { requireUser } from "@/lib/auth";
import { history, publishedModules, stats } from "@/lib/data";
import { cap, MODULES } from "@/lib/types";

export default async function Dashboard() {
  const user = await requireUser();
  const [attempts, modules] = await Promise.all([history(user.id), publishedModules()]);
  const s = stats(attempts, modules);
  const open = attempts.find((a) => a.status === "in_progress");
  return (
    <>
      <h1>Welcome, {user.name}</h1>
      <div className="stats">
        <div className="card stat main"><b>{s.overall ?? "–"}</b><span>Overall estimated band</span>{s.overall === null && <small>Pending: needs all four modules</small>}</div>
        {MODULES.map((m, i) => <div key={m} className="card stat"><b>{s.averages[i] ?? "–"}</b><span>{cap(m)} average</span></div>)}
        <div className="card stat"><b>{s.done.length}</b><span>Tests completed</span></div>
      </div>
      {open && <div className="card notice">You have an unfinished {open.module} test ({open.book_title}, Test {open.test_number}). <Link href={`/attempt/${open.id}`}>Continue →</Link></div>}
      <div className="two">
        <div className="card"><h2>Progress</h2><ProgressChart points={s.done.map((a) => ({ module: a.module, band: a.band!, at: a.submitted_at! }))} /></div>
        <div className="card">
          <h2>Recommended next test</h2>
          {s.next ? (
            <>
              <p>{s.next.book_title} · Test {s.next.number} · {cap(s.next.module)}<br /><span className="muted">{s.next.topic}</span></p>
              <StartButton moduleId={s.next.id} label="Start now" />
            </>
          ) : <p className="muted">You have tried every available test.</p>}
          <h2 style={{ marginTop: 24 }}>Weakness analysis</h2>
          {!s.weaknesses.length && <p className="muted">Complete a test to see your weak areas.</p>}
          {s.weaknesses.map((w) => (
            <div key={w.name} className="weak"><Link href={w.href}>{w.name}</Link><progress value={w.score} max={1} /><small className="muted">{w.note}</small></div>
          ))}
        </div>
      </div>
      <div className="card">
        <h2>Recent results</h2>
        {!s.done.length && <p className="muted">No results yet. <Link href="/library">Choose a test</Link></p>}
        {s.done.slice(0, 6).map((a) => (
          <Link key={a.id} href={`/attempt/${a.id}`} className="row"><b>{cap(a.module)}</b><span className="muted">{a.book_title} · Test {a.test_number}</span><span>Band {a.band} →</span></Link>
        ))}
      </div>
    </>
  );
}
