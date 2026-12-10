"use client";
import { useState } from "react";
import type { Content, Row } from "@/lib/types";
import { api, useAutosave, useCountdown } from "@/lib/client";
import AudioPlayer from "./AudioPlayer";
import GroupView from "./Questions";
import AnswerReview from "./AnswerReview";

type Props = { content: Content; module: "reading" | "listening"; remaining: number } & ({ attemptId: number; drillType?: never; saved: Record<string, string> } | { attemptId?: never; drillType: string; saved?: never });

export default function ObjectivePlayer({ content, module, remaining, attemptId, drillType, saved }: Props) {
  const [part, setPart] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>(saved ?? {});
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [rows, setRows] = useState<Row[]>();
  const saveState = useAutosave(attemptId ?? 0, { q: answers }, !!attemptId && !busy);

  const sections = content.sections!;
  const questions = sections.flatMap((s) => s.groups.flatMap((g) => g.questions));
  const unanswered = questions.filter((q) => !answers[q.n]?.trim());

  async function submit() {
    setBusy(true); setError(""); setConfirming(false);
    try {
      if (!attemptId) setRows((await api<{ rows: Row[] }>("/api/drills", { type: drillType, answers })).rows);
      else {
        await api(`/api/attempts/${attemptId}/submit`, { answers: { q: answers } });
        location.reload();
        return;
      }
    } catch (e) { setError((e as Error).message); }
    setBusy(false);
  }
  const timer = useCountdown(remaining, !!attemptId, submit);

  if (rows) return <><h1>{content.title}</h1><p>{rows.filter((r) => r.status === "correct").length}/{rows.length} correct</p><AnswerReview rows={rows} /></>;

  const section = sections[part];
  const goTo = (n: number) => {
    setPart(sections.findIndex((s) => s.groups.some((g) => g.questions.some((x) => x.n === n))));
    setTimeout(() => document.getElementById(`q${n}`)?.scrollIntoView({ block: "center", behavior: "smooth" }), 50);
  };

  return (
    <>
      <div className="bar">
        <strong>{content.title}</strong>
        <span className="tabs">
          {sections.map((_, i) => (
            <button key={i} className={i === part ? "tab on" : "tab"} onClick={() => setPart(i)}>{module === "reading" ? "Passage" : "Part"} {i + 1}</button>
          ))}
        </span>
        {attemptId && <span className="muted">{saveState}</span>}
        {attemptId && <span className={timer.left < 300 ? "pill warn" : "pill"} aria-label="Time remaining">{timer.label}</span>}
        <button className="btn" disabled={busy} onClick={() => (unanswered.length ? setConfirming(true) : submit())}>{busy ? "Submitting…" : "Submit"}</button>
      </div>
      {confirming && (
        <div className="card notice" role="alertdialog">
          <p><b>{unanswered.length} question(s) unanswered:</b> {unanswered.map((q) => q.n).join(", ")}</p>
          <button className="btn" onClick={submit}>Submit anyway</button>
          <button className="tab" onClick={() => { setConfirming(false); goTo(unanswered[0].n); }}>Go to first unanswered</button>
        </div>
      )}
      {error && <p className="error">{error}</p>}

      <div className={module === "reading" ? "split" : ""}>
        {module === "reading" ? (
          <article className="card passage">
            <h2>{section.title}</h2>
            {section.image && <img src={`/api/files/${section.image}`} alt="" className="figure" />}
            {section.text.split("\n\n").map((p, i) => <p key={i}>{p}</p>)}
          </article>
        ) : (
          <div className="card">
            <h2>{section.title}</h2>
            {/* All players stay mounted so switching tabs cannot reset the play-once rule. */}
            {sections.map((s, i) => (
              <div key={i} hidden={i !== part}><AudioPlayer file={s.audio} script={s.text} once={content.playOnce !== false} /></div>
            ))}
            {section.image && <img src={`/api/files/${section.image}`} alt="" className="figure" />}
          </div>
        )}
        <div className="card questions">
          {section.groups.map((g, i) => (
            <GroupView key={`${part}-${i}`} group={g} answers={answers} onChange={(n, v) => setAnswers((a) => ({ ...a, [n]: v }))} />
          ))}
        </div>
      </div>

      <div className="palette" aria-label="Question navigation">
        {questions.map((q) => <button key={q.n} className={answers[q.n]?.trim() ? "filled" : ""} onClick={() => goTo(q.n)}>{q.n}</button>)}
      </div>
    </>
  );
}
