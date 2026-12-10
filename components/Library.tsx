"use client";
import { useState } from "react";
import Link from "next/link";
import { cap, Module, MODULES } from "@/lib/types";

export type BookInfo = { id: number; title: string; tests: { number: number; modules: { id: number; module: Module; topic: string; status: string }[] }[] };

export default function Library({ books }: { books: BookInfo[] }) {
  const [filter, setFilter] = useState<Module | "all">("all");
  const [query, setQuery] = useState("");
  const shown = books.filter((b) =>
    b.tests.some((t) => t.modules.some((m) => (filter === "all" || m.module === filter) && `${b.title} test ${t.number} ${m.topic}`.toLowerCase().includes(query.toLowerCase()))),
  );
  return (
    <>
      <div className="filters">{(["all", ...MODULES] as const).map((m) => <button key={m} className={m === filter ? "tab on" : "tab"} onClick={() => setFilter(m)}>{cap(m)}</button>)}</div>
      <input className="search" placeholder="Search books or topics" value={query} onChange={(e) => setQuery(e.target.value)} />
      <div className="grid">
        {shown.map((b, i) => {
          const all = b.tests.flatMap((t) => t.modules).filter((m) => filter === "all" || m.module === filter);
          const done = all.filter((m) => m.status === "completed").length;
          return (
            <Link key={b.id} href={`/books/${b.id}`} className="card tile book">
              <div className={`cover c${i % 4}`}><b>{b.title}</b></div>
              <p className="muted">{b.tests.length} tests · {done}/{all.length} modules done</p>
              <progress value={done} max={all.length || 1} />
            </Link>
          );
        })}
      </div>
      {!shown.length && <p className="muted">No tests match.</p>}
    </>
  );
}
