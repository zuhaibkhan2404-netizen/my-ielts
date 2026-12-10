import Link from "next/link";
import ProgressChart from "@/components/ProgressChart";
import { currentUser } from "@/lib/auth";
import { history } from "@/lib/data";
import { cap, MODULES } from "@/lib/types";

export default async function Page({ searchParams }: { searchParams: Promise<{ module?: string }> }) {
  const user = await currentUser();
  const filter = (await searchParams).module;
  const all = await history(user.id);
  const shown = all.filter((a) => !filter || a.module === filter);
  const done = all.filter((a) => a.status === "completed");
  return (
    <>
      <h1>My results</h1>
      <div className="card"><ProgressChart points={shown.filter((a) => a.status === "completed").map((a) => ({ module: a.module, band: a.band!, at: a.submitted_at! }))} /></div>
      <div className="filters">
        <Link href="/history" className={!filter ? "tab on" : "tab"}>All</Link>
        {MODULES.map((m) => <Link key={m} href={`/history?module=${m}`} className={filter === m ? "tab on" : "tab"}>{cap(m)}</Link>)}
      </div>
      <div className="card scroll">
        {!shown.length ? <p className="muted">No attempts yet.</p> : (
          <table>
            <thead><tr><th>Date</th><th>Book</th><th>Test</th><th>Module</th><th>Score</th><th>Band</th><th>Change</th><th></th></tr></thead>
            <tbody>
              {shown.map((a) => {
                // Compare with the attempt before this one on the same test module.
                const earlier = done.filter((x) => x.module === a.module && x.book_title === a.book_title && x.test_number === a.test_number && x.submitted_at! < (a.submitted_at ?? a.started_at))[0];
                const delta = earlier && a.band != null ? a.band - earlier.band! : null;
                return (
                  <tr key={a.id}>
                    <td>{(a.submitted_at ?? a.started_at).toLocaleString("en-GB", { timeZone: "Asia/Karachi", dateStyle: "medium", timeStyle: "short" })}</td>
                    <td>{a.book_title}</td><td>{a.test_number}</td><td>{cap(a.module)}</td>
                    <td>{a.raw != null ? `${a.raw}/${a.total}` : "–"}</td>
                    <td><b>{a.status === "completed" ? a.band : a.status.replace("_", " ")}</b></td>
                    <td className={delta! > 0 ? "ok-text" : delta! < 0 ? "error" : "muted"}>{delta === null ? "–" : delta > 0 ? `+${delta}` : delta}</td>
                    <td><Link href={`/attempt/${a.id}`}>Open</Link></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
