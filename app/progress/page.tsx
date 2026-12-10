"use client";
import { useEffect, useState } from "react";
import { readHistory } from "@/lib/client";
import { roundBand } from "@/lib/score";
import { Attempt, MODULES } from "@/lib/types";

export default function Progress() {
  const [history, setHistory] = useState<Attempt[]>([]);
  useEffect(() => setHistory(readHistory()), []);
  const latest = MODULES.map((m) => history.find((a) => a.module === m)?.band);
  const overall = latest.every((b) => b !== undefined) ? roundBand((latest as number[]).reduce((a, b) => a + b, 0) / 4) : "–";
  return (
    <>
      <h1>Your progress</h1>
      <div className="card result">
        <div className="score">
          <div><b>{overall}</b><span>Overall (latest)</span></div>
          {MODULES.map((m, i) => <div key={m}><b>{latest[i] ?? "–"}</b><span>{m}</span></div>)}
        </div>
      </div>
      <div className="card">
        {history.length === 0 && <p className="muted">No attempts yet. Results are stored in this browser only.</p>}
        {history.map((a) => (
          <p key={a.at}><b>Band {a.band}</b> · {a.module} · {a.title} · {a.detail} <span className="muted">· {new Date(a.at).toLocaleString()}</span></p>
        ))}
      </div>
    </>
  );
}
