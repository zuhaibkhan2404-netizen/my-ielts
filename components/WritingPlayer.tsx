"use client";
import { useEffect, useState } from "react";
import type { Chart, WritingTest } from "@/lib/types";
import { evaluate, saveAttempt, useCountdown } from "@/lib/client";
import Feedback, { Graded } from "./Feedback";

const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;
const COLORS = ["#4f46e5", "#0d9488", "#d97706", "#db2777"];

function BarChart({ chart }: { chart: Chart }) {
  const max = Math.max(...chart.series.flatMap((s) => s.values));
  return (
    <figure>
      <figcaption><b>{chart.title}</b> ({chart.unit})</figcaption>
      <div className="legend">{chart.series.map((s, i) => <span key={s.name}><i style={{ background: COLORS[i] }} />{s.name}</span>)}</div>
      {chart.labels.map((label, li) => (
        <div className="chart-row" key={label}>
          <span>{label}</span>
          <div>
            {chart.series.map((s, i) => (
              <div className="chart-bar" key={s.name}>
                <i style={{ width: `${(s.values[li] / max) * 85}%`, background: COLORS[i] }} />{s.values[li]}
              </div>
            ))}
          </div>
        </div>
      ))}
    </figure>
  );
}

export default function WritingPlayer({ test }: { test: WritingTest }) {
  const [started, setStarted] = useState(false);
  const [task, setTask] = useState(0);
  const [text, setText] = useState(["", ""]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{ band: number; tasks: Graded[] }>();
  const timer = useCountdown(3600, started && !result);
  const draftKey = `ielts.draft.${test.id}`;

  useEffect(() => {
    try { const d = JSON.parse(localStorage.getItem(draftKey) || "null"); if (d) setText(d); } catch {}
  }, [draftKey]);

  function edit(value: string) {
    const next = text.map((t, i) => (i === task ? value : t));
    setText(next);
    try { localStorage.setItem(draftKey, JSON.stringify(next)); } catch {}
  }

  async function submit() {
    setBusy(true); setError("");
    try {
      const r = await evaluate<{ band: number; tasks: Graded[] }>({ module: "writing", testId: test.id, task1: text[0], task2: text[1] });
      setResult(r);
      saveAttempt({ module: "writing", testId: test.id, title: test.title, band: r.band, detail: `Task 1: ${r.tasks[0].band}, Task 2: ${r.tasks[1].band}` });
      try { localStorage.removeItem(draftKey); } catch {}
    } catch (e) { setError((e as Error).message); }
    setBusy(false);
  }

  if (!started)
    return (
      <div className="card intro">
        <h1>{test.title}</h1>
        <p>{test.topic}</p>
        <p className="muted">2 tasks · 60 minutes · marked by Claude</p>
        <button className="btn" onClick={() => setStarted(true)}>Start</button>
      </div>
    );

  return (
    <>
      <div className="bar">
        <strong>{test.title}</strong>
        <span className="tabs">{[0, 1].map((i) => <button key={i} className={i === task ? "tab on" : "tab"} onClick={() => setTask(i)}>Task {i + 1}</button>)}</span>
        <span className={timer.left < 300 ? "pill warn" : "pill"}>{timer.left ? timer.label : "Time is up"}</span>
        <button className="btn" onClick={submit} disabled={busy || !!result || words(text[0]) < 20 || words(text[1]) < 20}>
          {busy ? "Claude is marking…" : "Submit both tasks"}
        </button>
      </div>
      {error && <p className="error">{error}</p>}
      {result && (
        <>
          <div className="card result"><div className="score"><div><b>{result.band}</b><span>Writing band (AI estimate)</span></div></div></div>
          {result.tasks.map((t, i) => <Feedback key={i} title={`Task ${i + 1}`} data={t} />)}
        </>
      )}
      <div className="split">
        <article className="card passage">
          <h2>Writing Task {task + 1}</h2>
          <p className="muted">Spend about {task ? 40 : 20} minutes. Write at least {task ? 250 : 150} words.</p>
          <p>{task ? test.task2.prompt : test.task1.prompt}</p>
          {task === 0 && <BarChart chart={test.task1.chart} />}
        </article>
        <div className="card editor">
          <textarea value={text[task]} onChange={(e) => edit(e.target.value)} placeholder="Write your answer here. Your draft saves automatically." disabled={!!result} spellCheck={false} />
          <p className="muted">{words(text[task])} words</p>
        </div>
      </div>
    </>
  );
}
