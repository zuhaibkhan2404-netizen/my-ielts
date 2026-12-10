"use client";
import { useState } from "react";
import type { Content } from "@/lib/types";
import { api, useAutosave, useCountdown } from "@/lib/client";
import BarChart from "./BarChart";

const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

export default function WritingPlayer({ content, attemptId, remaining, saved }: { content: Content; attemptId: number; remaining: number; saved: [string, string] }) {
  const [task, setTask] = useState(0);
  const [text, setText] = useState<string[]>(saved);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const timer = useCountdown(remaining, true);
  const saveState = useAutosave(attemptId, { task1: text[0], task2: text[1] }, !busy);
  const short = [150, 250].map((min, i) => (words(text[i]) < min ? `Task ${i + 1} is under ${min} words` : "")).filter(Boolean);
  const [confirming, setConfirming] = useState(false);

  async function submit() {
    setBusy(true); setError(""); setConfirming(false);
    try {
      await api(`/api/attempts/${attemptId}/submit`, { answers: { task1: text[0], task2: text[1] } });
      location.reload();
    } catch (e) { setError((e as Error).message); setBusy(false); }
  }

  return (
    <>
      <div className="bar">
        <strong>{content.title}</strong>
        <span className="tabs">{[0, 1].map((i) => <button key={i} className={i === task ? "tab on" : "tab"} onClick={() => setTask(i)}>Task {i + 1}</button>)}</span>
        <span className="muted">{saveState}</span>
        <span className={timer.left < 300 ? "pill warn" : "pill"}>{timer.left ? timer.label : "Time is up"}</span>
        <button className="btn" disabled={busy || words(text[0]) < 20 || words(text[1]) < 20} onClick={() => (short.length ? setConfirming(true) : submit())}>
          {busy ? "Claude is marking… (about a minute)" : "Submit both tasks"}
        </button>
      </div>
      {confirming && (
        <div className="card notice" role="alertdialog">
          <p><b>{short.join(". ")}.</b> Short answers lose marks.</p>
          <button className="btn" onClick={submit}>Submit anyway</button>
          <button className="tab" onClick={() => setConfirming(false)}>Keep writing</button>
        </div>
      )}
      {error && <p className="error">{error}</p>}
      <div className="split">
        <article className="card passage">
          <h2>Writing Task {task + 1}</h2>
          <p className="muted">Spend about {task ? 40 : 20} minutes. Write at least {task ? 250 : 150} words.</p>
          <p>{task ? content.task2!.prompt : content.task1!.prompt}</p>
          {task === 0 && content.task1!.image && <img src={`/api/files/${content.task1!.image}`} alt="Task 1 figure" className="figure" />}
          {task === 0 && content.task1!.chart && <BarChart chart={content.task1!.chart} />}
        </article>
        <div className="card editor">
          <textarea value={text[task]} onChange={(e) => setText(text.map((t, i) => (i === task ? e.target.value : t)))} placeholder="Write your answer here. It saves automatically." disabled={busy} spellCheck={false} />
          <p className="muted">{words(text[task])} words</p>
        </div>
      </div>
    </>
  );
}
