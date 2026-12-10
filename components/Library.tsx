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
  const books = Array.from({ length: Math.ceil(sets.length / 4) }, (_, i) => ({ number: i + 1, tests: sets.slice(i * 4, i * 4 + 4) }));
  const shown = books
    .map((b) => ({
      ...b,
      tests: b.tests.filter(
        (s) =>
          (filter === "all" || s.tests.some((t) => t.module === filter)) &&
          `book ${b.number} test ${s.number} ${s.tests.map((t) => t.topic).join(" ")}`.toLowerCase().includes(query.toLowerCase()),
      ),
    }))
    .filter((b) => b.tests.length);

  return (
    <>
      <h1>My IELTS Books</h1>
      <div className="filters">
        {(["all", ...MODULES] as const).map((m) => (
          <button key={m} className={m === filter ? "tab on" : "tab"} onClick={() => setFilter(m)}>{cap(m)}</button>
        ))}
      </div>
      <input className="search" placeholder="Search books or topics" value={query} onChange={(e) => setQuery(e.target.value)} />
      {last && (
        <Link href={`/sets/${last.id}`} className="card tile continue">
          <span className="muted">Continue</span>
          <h2>Test {last.number}</h2>
          <span>{done(last.id)} of {last.tests.length} modules done →</span>
          <progress value={done(last.id)} max={last.tests.length} />
        </Link>
      )}
      {shown.map((b) => (
        <section key={b.number} className="card book">
          <div className={`cover c${b.number % 4}`}><small>My IELTS</small><b>{b.number}</b><small>Book</small></div>
          <div className="book-tests">
            <h2>My IELTS Book {b.number}</h2>
            {b.tests.map((s) => (
              <Link key={s.id} href={filter === "all" ? `/sets/${s.id}` : `/${filter}/${s.id}`} className="row">
                <b>Test {s.number}</b>
                <span className="muted">{s.tests.map((t) => cap(t.module)).join(" · ")}</span>
                <span>{done(s.id) ? `${done(s.id)}/${s.tests.length} done` : "Start"} →</span>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}
