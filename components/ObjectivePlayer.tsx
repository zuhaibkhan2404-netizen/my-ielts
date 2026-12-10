"use client";
import { useState } from "react";
import Link from "next/link";
import type { Group, ObjectiveTest, Question } from "@/lib/types";
import { allQuestions, bandFor, isCorrect } from "@/lib/score";
import { evaluate, saveAttempt, useCountdown } from "@/lib/client";
import AudioPlayer from "./AudioPlayer";

type Review = { summary: string; mistakes: { n: number; why: string; tip: string }[]; studyPlan: string[] };

const TYPE_NAMES = { tfng: "True / False / Not Given", ynng: "Yes / No / Not Given", mcq: "Multiple choice", gap: "Completion", matching: "Matching" };

const FIXED: Record<string, string[]> = { tfng: ["TRUE", "FALSE", "NOT GIVEN"], ynng: ["YES", "NO", "NOT GIVEN"] };

export default function ObjectivePlayer({ test, module, drill = false }: { test: ObjectiveTest; module: "reading" | "listening"; drill?: boolean }) {
  const [started, setStarted] = useState(false);
  const [done, setDone] = useState(false);
  const [part, setPart] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [review, setReview] = useState<Review>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const questions = allQuestions(test);
  const correct = questions.filter((q) => isCorrect(q, answers[q.n])).length;
  const band = bandFor(module, correct, questions.length);

  function submit() {
    if (done) return;
    setDone(true);
    speechSynthesis?.cancel();
    if (!drill) saveAttempt({ module, testId: test.id, title: test.title, band, detail: `${correct}/${questions.length}` });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  // Latest answers are needed when the timer ends, so the callback is rebuilt on each render.
  const timer = useCountdown(test.minutes * 60, started && !done, submit);

  async function explain() {
    setBusy(true); setError("");
    try { setReview(await evaluate<Review>({ module, testId: test.id, answers })); }
    catch (e) { setError((e as Error).message); }
    setBusy(false);
  }

  if (!started)
    return (
      <div className="card intro">
        <h1>{test.title}</h1>
        <p>{test.topic}</p>
        <p className="muted">
          {questions.length} questions · {test.minutes} minutes · {test.sections.length} {module === "reading" ? "passage(s)" : "part(s)"}
          {module === "listening" && !drill && " · each recording plays once"}
        </p>
        <button className="btn" onClick={() => setStarted(true)}>Start</button>
      </div>
    );

  const section = test.sections[part];
  return (
    <>
      <div className="bar">
        <strong>{test.title}</strong>
        <span className="tabs">
          {test.sections.map((s, i) => (
            <button key={i} className={i === part ? "tab on" : "tab"} onClick={() => setPart(i)}>
              {module === "reading" ? "Passage" : "Part"} {i + 1}
            </button>
          ))}
        </span>
        {done ? <span className="pill">Finished</span> : <span className={timer.left < 300 ? "pill warn" : "pill"}>{timer.label}</span>}
        {!done && <button className="btn" onClick={submit}>Submit</button>}
      </div>

      {done && (
        <div className="card result">
          <div className="score">
            {!drill && <div><b>{band}</b><span>Estimated band</span></div>}
            <div><b>{correct}/{questions.length}</b><span>Correct</span></div>
          </div>
          {[
            ...test.sections.map((s, i) => ({ name: `${module === "reading" ? "Passage" : "Part"} ${i + 1}`, qs: s.groups.flatMap((g) => g.questions) })),
            ...Object.entries(TYPE_NAMES).map(([type, name]) => ({ name, qs: test.sections.flatMap((s) => s.groups.filter((g) => g.type === type).flatMap((g) => g.questions)) })),
          ]
            .filter((row) => row.qs.length)
            .map((row) => (
              <div key={row.name} className="breakdown">
                <span>{row.name}</span>
                <progress value={row.qs.filter((q) => isCorrect(q, answers[q.n])).length} max={row.qs.length} />
                <span>{row.qs.filter((q) => isCorrect(q, answers[q.n])).length}/{row.qs.length}</span>
              </div>
            ))}
          {!drill && !review && <button className="btn" onClick={explain} disabled={busy}>{busy ? "Claude is reviewing…" : "Get Claude's review of my mistakes"}</button>}
          {error && <p className="error">{error}</p>}
          {review && (
            <div>
              <p>{review.summary}</p>
              {review.mistakes.map((m) => <p key={m.n}><b>Q{m.n}.</b> {m.why} <em>Tip: {m.tip}</em></p>)}
              <h3>Study plan</h3>
              <ul>{review.studyPlan.map((s, i) => <li key={i}>{s}</li>)}</ul>
            </div>
          )}
          <p><Link href={drill ? "/drills" : `/sets/${test.id}`}>{drill ? "Back to drills" : "See full test result"}</Link></p>
        </div>
      )}

      <div className={module === "reading" ? "split" : ""}>
        {module === "reading" ? (
          <article className="card passage">
            <h2>{section.title}</h2>
            {section.text.split("\n\n").map((p, i) => <p key={i}>{p}</p>)}
          </article>
        ) : (
          <div className="card">
            <h2>{section.title}</h2>
            {/* All players stay mounted so switching tabs cannot reset the play-once rule. */}
            {test.sections.map((s, i) => (
              <div key={i} hidden={i !== part}><AudioPlayer script={s.text} once={!drill && !done} /></div>
            ))}
            {done && <details><summary>Show transcript</summary>{section.text.split("\n").map((l, i) => <p key={i}>{l}</p>)}</details>}
          </div>
        )}
        <div className="card questions">
          {section.groups.map((g, i) => (
            <GroupView key={`${part}-${i}`} group={g} answers={answers} done={done} onChange={(n, v) => setAnswers((a) => ({ ...a, [n]: v }))} />
          ))}
        </div>
      </div>

      <div className="palette">
        {questions.map((q) => (
          <button
            key={q.n}
            className={done ? (isCorrect(q, answers[q.n]) ? "ok" : "bad") : answers[q.n] ? "filled" : ""}
            onClick={() => {
              setPart(test.sections.findIndex((s) => s.groups.some((g) => g.questions.some((x) => x.n === q.n))));
              setTimeout(() => document.getElementById(`q${q.n}`)?.scrollIntoView({ block: "center", behavior: "smooth" }), 50);
            }}
          >
            {q.n}
          </button>
        ))}
      </div>
    </>
  );
}

function GroupView({ group, answers, done, onChange }: { group: Group; answers: Record<number, string>; done: boolean; onChange: (n: number, v: string) => void }) {
  const input = (q: Question) => {
    const common = { value: answers[q.n] || "", disabled: done, "aria-label": `Question ${q.n}` };
    if (group.type === "gap") return <input {...common} autoComplete="off" spellCheck={false} onChange={(e) => onChange(q.n, e.target.value)} />;
    if (group.type === "matching")
      return (
        <select {...common} onChange={(e) => onChange(q.n, e.target.value)}>
          <option value="">Choose</option>
          {group.options?.map((o) => <option key={o.key} value={o.key}>{o.key}</option>)}
        </select>
      );
    const options = group.type === "mcq" ? q.options! : FIXED[group.type].map((v) => ({ key: v, text: "" }));
    return (
      <div className="choices">
        {options.map((o) => (
          <label key={o.key}>
            <input type="radio" name={`q${q.n}`} disabled={done} checked={answers[q.n] === o.key} onChange={() => onChange(q.n, o.key)} />
            <span><b>{o.key}</b> {o.text}</span>
          </label>
        ))}
      </div>
    );
  };
  const nums = group.questions.map((q) => q.n);
  return (
    <section className="group">
      <h3>{nums.length > 1 ? `Questions ${nums[0]}–${nums[nums.length - 1]}` : `Question ${nums[0]}`}</h3>
      <p className="muted">{group.instructions}</p>
      {group.options && <ul className="options">{group.options.map((o) => <li key={o.key}><b>{o.key}</b> {o.text}</li>)}</ul>}
      {group.questions.map((q) => (
        <div key={q.n} id={`q${q.n}`} className="q">
          <p><b>{q.n}.</b> {q.text}</p>
          {input(q)}
          {done && (
            <p className={isCorrect(q, answers[q.n]) ? "ok-text" : "error"}>
              {isCorrect(q, answers[q.n]) ? "Correct" : `Correct answer: ${[q.answer].flat()[0]}`}
            </p>
          )}
        </div>
      ))}
    </section>
  );
}
