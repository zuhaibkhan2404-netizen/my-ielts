"use client";
import { useState } from "react";
import { QTYPES, QType, Row } from "@/lib/types";

const count = (rows: Row[]) => rows.filter((r) => r.status === "correct").length;

export default function AnswerReview({ rows, label = "Part" }: { rows: Row[]; label?: string }) {
  const [filter, setFilter] = useState<"all" | Row["status"]>("all");
  const groups = [
    ...[...new Set(rows.map((r) => r.part))].map((p) => ({ name: `${label} ${p}`, rows: rows.filter((r) => r.part === p) })),
    ...(Object.keys(QTYPES) as QType[]).map((t) => ({ name: QTYPES[t], rows: rows.filter((r) => r.type === t) })),
  ].filter((g) => g.rows.length);
  return (
    <>
      <div className="card">
        {groups.map((g) => (
          <div key={g.name} className="breakdown"><span>{g.name}</span><progress value={count(g.rows)} max={g.rows.length} /><span>{count(g.rows)}/{g.rows.length}</span></div>
        ))}
      </div>
      <div className="filters">
        {(["all", "correct", "incorrect", "unanswered"] as const).map((f) => (
          <button key={f} className={filter === f ? "tab on" : "tab"} onClick={() => setFilter(f)}>{f} ({f === "all" ? rows.length : rows.filter((r) => r.status === f).length})</button>
        ))}
      </div>
      {rows.filter((r) => filter === "all" || r.status === filter).map((r) => (
        <div key={r.n} className={`card answer ${r.status}`}>
          <p><b>Question {r.n}.</b> {r.text}</p>
          <p>Your answer: <b>{r.given || "(no answer)"}</b><br />Correct answer: <b>{r.correct}</b><br />Status: <b className="status">{r.status.toUpperCase()}</b></p>
          {r.explanation && <p className="muted">Explanation: {r.explanation}</p>}
          {r.reference && <p className="muted">In the text: “{r.reference}”</p>}
        </div>
      ))}
    </>
  );
}
