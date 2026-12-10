"use client";
import { useEffect, useState } from "react";
import { readHistory } from "@/lib/client";
import type { Attempt } from "@/lib/types";
import { ReportCard } from "./Report";
import type { SetInfo } from "./Library";

export default function Results({ sets }: { sets: SetInfo[] }) {
  const [history, setHistory] = useState<Attempt[]>([]);
  useEffect(() => setHistory(readHistory()), []);
  const attempted = sets.filter((s) => history.some((a) => a.testId === s.id));
  return (
    <>
      <h1>My results</h1>
      {history.length === 0 && <p className="muted">No attempts yet. Results are stored in this browser only.</p>}
      {attempted.map((s) => (
        <ReportCard key={s.id} id={s.id} title={`Test ${s.number}`} modules={s.tests.map((t) => t.module)} history={history} />
      ))}
      {history.length > 0 && (
        <div className="card">
          <h2>All attempts</h2>
          {history.map((a) => (
            <p key={a.at}><b>Band {a.band}</b> · {a.title} · {a.detail} <span className="muted">· {new Date(a.at).toLocaleString()}</span></p>
          ))}
        </div>
      )}
    </>
  );
}
