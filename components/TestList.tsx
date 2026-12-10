"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { readHistory } from "@/lib/client";
import type { Attempt, Module } from "@/lib/types";

export default function TestList({ module, tests }: { module: Module; tests: { id: string; title: string; topic: string }[] }) {
  const [history, setHistory] = useState<Attempt[]>([]);
  const [query, setQuery] = useState("");
  useEffect(() => setHistory(readHistory()), []);
  return (
    <>
      <input className="search" placeholder="Search by topic" value={query} onChange={(e) => setQuery(e.target.value)} />
      <div className="grid">
        {tests.filter((t) => `${t.title} ${t.topic}`.toLowerCase().includes(query.toLowerCase())).map((t) => {
          const mine = history.filter((a) => a.module === module && a.testId === t.id);
          return (
            <Link key={t.id} href={`/${module}/${t.id}`} className="card tile">
              <h2>{t.title}</h2>
              <p className="muted">{t.topic}</p>
              <span>{mine.length ? `Best band ${Math.max(...mine.map((a) => a.band))} · retake →` : "Start →"}</span>
            </Link>
          );
        })}
      </div>
    </>
  );
}
