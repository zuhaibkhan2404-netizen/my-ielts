"use client";
import { useEffect, useRef, useState } from "react";
import type { SpeakingTest } from "@/lib/types";
import { evaluate, saveAttempt, useCountdown } from "@/lib/client";
import Feedback, { Graded } from "./Feedback";

type Turn = { part: number; question: string; answer: string; seconds: number };

export default function SpeakingPlayer({ test }: { test: SpeakingTest }) {
  const steps = [
    ...test.part1.map((q) => ({ part: 1, q, limit: 45 })),
    { part: 2, q: test.part2.cue, limit: 120 },
    ...test.part3.map((q) => ({ part: 3, q, limit: 75 })),
  ];
  const [i, setI] = useState(-1);
  const [turns, setTurns] = useState<Turn[]>(() => steps.map((s) => ({ part: s.part, question: s.q, answer: "", seconds: 0 })));
  const [recording, setRecording] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [clip, setClip] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<Graded>();
  const rec = useRef<any>(null);
  const media = useRef<MediaRecorder | null>(null);
  const began = useRef(0);
  const active = useRef(false);

  const step = steps[i];
  const answerTimer = useCountdown(step?.limit ?? 45, recording, stop);
  const prepTimer = useCountdown(60, preparing, () => setPreparing(false));

  useEffect(() => () => { speechSynthesis.cancel(); active.current = false; rec.current?.stop(); media.current?.stream.getTracks().forEach((t) => t.stop()); }, []);

  const update = (patch: Partial<Turn>, at = i) => setTurns((all) => all.map((t, n) => (n === at ? { ...t, ...patch } : t)));

  function say(text: string) {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "en-GB";
    speechSynthesis.speak(u);
  }

  function go(n: number) {
    stop();
    setClip(""); setError("");
    setI(n);
    setPreparing(steps[n]?.part === 2);
    if (steps[n]) say(steps[n].q);
  }

  async function start() {
    setError(""); setPreparing(false); speechSynthesis.cancel();
    let stream: MediaStream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch { setError("Microphone access was blocked. Allow it, or type your answer below."); return; }
    const chunks: Blob[] = [];
    const m = new MediaRecorder(stream);
    m.ondataavailable = (e) => chunks.push(e.data);
    m.onstop = () => { setClip(URL.createObjectURL(new Blob(chunks, { type: m.mimeType }))); stream.getTracks().forEach((t) => t.stop()); };
    m.start();
    media.current = m;
    began.current = Date.now();
    active.current = true;
    setRecording(true);

    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) { setError("This browser cannot transcribe speech. Use Chrome or Edge, or type your answer below."); return; }
    const at = i;
    let saved = turns[at].answer ? turns[at].answer + " " : "";
    const listen = () => {
      const r = new SR();
      r.lang = "en-US"; r.continuous = true; r.interimResults = true;
      let current = "";
      r.onresult = (e: any) => {
        current = Array.from(e.results as ArrayLike<any>).map((x) => x[0].transcript).join(" ");
        update({ answer: saved + current }, at);
      };
      // The browser ends recognition after silence; restart while the candidate is still recording.
      r.onend = () => { if (current) saved += current + " "; if (active.current && rec.current === r) listen(); };
      rec.current = r;
      r.start();
    };
    listen();
  }

  function stop() {
    if (!active.current) return;
    active.current = false;
    setRecording(false);
    rec.current?.stop();
    if (media.current?.state === "recording") media.current.stop();
    update({ seconds: Math.round((Date.now() - began.current) / 1000) });
  }

  async function submit() {
    setBusy(true); setError("");
    try {
      const r = await evaluate<Graded>({ module: "speaking", testId: test.id, turns });
      setResult(r);
      saveAttempt({ module: "speaking", testId: test.id, title: test.title, band: r.band, detail: "Pronunciation not scored" });
    } catch (e) { setError((e as Error).message); }
    setBusy(false);
  }

  if (i < 0)
    return (
      <div className="card intro">
        <h1>{test.title}</h1>
        <p>{test.topic}</p>
        <p className="muted">Parts 1–3 · about 12 minutes · use Chrome or Edge with a microphone</p>
        <p className="muted">Claude marks your transcript for fluency, vocabulary and grammar. Pronunciation is not scored. Your browser may send audio to its speech service to transcribe it.</p>
        <button className="btn" onClick={() => go(0)}>Start</button>
      </div>
    );

  if (i >= steps.length)
    return (
      <>
        <div className="card">
          <h1>Review your answers</h1>
          {turns.map((t, n) => <p key={n}><b>Part {t.part}: {t.question}</b><br />{t.answer || <span className="muted">No answer</span>}</p>)}
          {!result && <button className="btn" onClick={submit} disabled={busy || turns.every((t) => !t.answer)}>{busy ? "Claude is marking…" : "Get my band score"}</button>}
          {!result && <button className="tab" onClick={() => go(0)}>Go back</button>}
          {error && <p className="error">{error}</p>}
        </div>
        {result && <Feedback title="Speaking (without pronunciation)" data={result} />}
      </>
    );

  return (
    <div className="card speaking">
      <p className="muted">Part {step.part} · question {i + 1} of {steps.length}</p>
      <h2>{step.q}</h2>
      {step.part === 2 && <ul>{test.part2.points.map((p) => <li key={p}>{p}</li>)}</ul>}
      {preparing && <p className="pill">Preparation time {prepTimer.label}</p>}
      <p>
        <button className="btn" onClick={recording ? stop : start}>{recording ? `■ Stop (${answerTimer.label})` : "● Record answer"}</button>
        <button className="tab" onClick={() => say(step.q)} disabled={recording}>Hear question again</button>
      </p>
      {clip && <audio controls src={clip} />}
      <textarea value={turns[i].answer} onChange={(e) => update({ answer: e.target.value })} placeholder="Your words appear here" readOnly={recording} />
      {error && <p className="error">{error}</p>}
      <p>
        {i > 0 && <button className="tab" onClick={() => go(i - 1)}>Previous</button>}
        <button className="btn" onClick={() => go(i + 1)}>{i === steps.length - 1 ? "Finish" : "Next question"}</button>
      </p>
    </div>
  );
}
