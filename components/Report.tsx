"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { readHistory } from "@/lib/client";
import { roundBand } from "@/lib/score";
import { Attempt, Module, MODULES } from "@/lib/types";

/** Band report for one test: latest result of each module, and the overall band once all four exist. */
export function ReportCard({ id, title, modules, history }: { id: string; title: string; modules: Module[]; history: Attempt[] }) {
  const latest = MODULES.map((m) => history.find((a) => a.testId === id && a.module === m));
  const overall = latest.every(Boolean) ? roundBand(latest.reduce((s, a) => s + a!.band, 0) / 4) : null;
  return (
    <div className="card">
      <h2>{title}: result</h2>
      <div className="score">
        <div><b>{overall ?? "–"}</b><span>Overall band</span></div>
        {MODULES.map((m, i) => (
          <div key={m}>
            <b>{latest[i]?.band ?? "–"}</b>
            <span>{m}</span>
            <small>{latest[i]?.detail ?? (modules.includes(m) ? <Link href={`/${m}/${id}`}>Take test</Link> : "Not in this test")}</small>
          </div>
        ))}
      </div>
      {overall === null && <p className="muted">The overall band appears after all four modules are done.</p>}
    </div>
  );
}

export default function Report(props: { id: string; title: string; modules: Module[] }) {
  const [history, setHistory] = useState<Attempt[]>([]);
  useEffect(() => setHistory(readHistory()), []);
  return <ReportCard {...props} history={history} />;
}
