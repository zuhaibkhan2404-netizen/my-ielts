"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { readHistory } from "@/lib/client";
import { Attempt, Module, MODULES } from "@/lib/types";

export type SetInfo = { id: string; number: number; tests: { module: Module; topic: string }[] };
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

export default function Library({ sets }: { sets: SetInfo[] }) {
  const [filter, setFilter] = useState<Module | "all">("all");
  const [query, setQuery] = useState("");
  const [history, setHistory] = useState<Attempt[]>([]);
  useEffect(() => setHistory(readHistory()), []);

  const done = (id: string) => new Set(history.filter((a) => a.testId === id).map((a) => a.module)).size;
  const last = history[0] && sets.find((s) => s.id === history[0].testId);
  const href = (s: SetInfo) => (filter === "all" ? `/sets/${s.id}` : `/${filter}/${s.id}`);
  const shown = sets.filter(
    (s) =>
      (filter === "all" || s.tests.some((t) => t.module === filter)) &&
      `practice set ${s.number} ${s.tests.map((t) => t.topic).join(" ")}`.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <>
      <h1>Test library</h1>
      <div className="filters">
        {(["all", ...MODULES] as const).map((m) => (
          <button key={m} className={m === filter ? "tab on" : "tab"} onClick={() => setFilter(m)}>{cap(m)}</button>
        ))}
      </div>
      <input className="search" placeholder="Search sets or topics" value={query} onChange={(e) => setQuery(e.target.value)} />
      {last && (
        <Link href={`/sets/${last.id}`} className="card tile continue">
          <span className="muted">Continue</span>
          <h2>Practice Set {last.number}</h2>
          <span>{done(last.id)} of {last.tests.length} skills done →</span>
          <progress value={done(last.id)} max={last.tests.length} />
        </Link>
      )}
      <div className="grid">
        {shown.map((s) => (
          <Link key={s.id} href={href(s)} className="card tile set">
            <div className={`cover c${s.number % 4}`}><small>IELTS-style</small><b>{s.number}</b><small>Practice Set</small></div>
            <h2>Practice Set {s.number}</h2>
            <p className="muted">{s.tests.map((t) => cap(t.module)).join(" · ")}</p>
            <span>{done(s.id) ? `${done(s.id)} of ${s.tests.length} done` : `${s.tests.length} tests`} →</span>
          </Link>
        ))}
      </div>
    </>
  );
}
