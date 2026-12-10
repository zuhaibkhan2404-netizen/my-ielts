"use client";
import { useEffect, useRef, useState } from "react";
import type { Content, Turn } from "@/lib/types";
import { api, upload, useAutosave, useCountdown } from "@/lib/client";

/** 16 kHz mono WAV of the first 30 seconds, the format pronunciation assessment needs. */
async function toWav(blob: Blob) {
  const ctx = new AudioContext();
  const source = await ctx.decodeAudioData(await blob.arrayBuffer());
  await ctx.close();
  const length = Math.ceil(Math.min(30, source.duration) * 16000);
  const off = new OfflineAudioContext(1, length, 16000);
  const node = off.createBufferSource();
  node.buffer = source;
  node.connect(off.destination);
  node.start();
  const data = (await off.startRendering()).getChannelData(0);
  const view = new DataView(new ArrayBuffer(44 + data.length * 2));
  const text = (at: number, s: string) => [...s].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
  text(0, "RIFF"); view.setUint32(4, 36 + data.length * 2, true); text(8, "WAVEfmt ");
  [[16, 16, 4], [20, 1, 2], [22, 1, 2], [24, 16000, 4], [28, 32000, 4], [32, 2, 2], [34, 16, 2]].forEach(([at, v, n]) => (n === 4 ? view.setUint32(at, v, true) : view.setUint16(at, v, true)));
  text(36, "data"); view.setUint32(40, data.length * 2, true);
  data.forEach((x, i) => view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x)) * 0x7fff, true));
  return new Blob([view], { type: "audio/wav" });
}

export default function SpeakingPlayer({ content, attemptId, saved, pronunciation }: { content: Content; attemptId: number; saved?: Turn[]; pronunciation: boolean }) {
  const steps = [
    ...content.part1!.map((q) => ({ part: 1, q, limit: 45 })),
    { part: 2, q: content.part2!.cue, limit: 120 },
    ...content.part3!.map((q) => ({ part: 3, q, limit: 75 })),
  ];
  const [i, setI] = useState(-1);
  const [turns, setTurns] = useState<Turn[]>(() => steps.map((_, n) => saved?.[n] ?? { answer: "", seconds: 0 }));
  const [recording, setRecording] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [uploading, setUploading] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const rec = useRef<any>(null);
  const media = useRef<MediaRecorder | null>(null);
  const began = useRef(0);
  const active = useRef(false);

  const step = steps[i];
  const answerTimer = useCountdown(step?.limit ?? 45, recording, stop);
  const prepTimer = useCountdown(60, preparing, () => setPreparing(false));
  const saveState = useAutosave(attemptId, { turns }, !busy);

  useEffect(() => () => { speechSynthesis.cancel(); active.current = false; rec.current?.stop(); media.current?.stream.getTracks().forEach((t) => t.stop()); }, []);

  const update = (at: number, patch: Partial<Turn>) => setTurns((all) => all.map((t, n) => (n === at ? { ...t, ...patch } : t)));

  function say(text: string) {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "en-GB";
    speechSynthesis.speak(u);
  }

  function go(n: number) {
    stop();
    setError("");
    setI(n);
    setPreparing(steps[n]?.part === 2 && !turns[n].answer);
    if (steps[n]) say(steps[n].q);
  }

  async function save(at: number, blob: Blob) {
    setUploading((n) => n + 1);
    try {
      const file = await upload(blob, `answer-${at + 1}`, "recording");
      const wav = pronunciation ? await upload(await toWav(blob), `answer-${at + 1}.wav`, "recording") : undefined;
      update(at, { file, wav });
    } catch (e) { setError(`Recording not saved: ${(e as Error).message}`); }
    setUploading((n) => n - 1);
  }

  async function start() {
    setError(""); setPreparing(false); speechSynthesis.cancel();
    let stream: MediaStream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch { setError("Microphone access was blocked. Allow it, or type your answer below."); return; }
    const at = i;
    const chunks: Blob[] = [];
    const m = new MediaRecorder(stream, { audioBitsPerSecond: 48000 });
    m.ondataavailable = (e) => chunks.push(e.data);
    m.onstop = () => { stream.getTracks().forEach((t) => t.stop()); void save(at, new Blob(chunks, { type: m.mimeType.split(";")[0] })); };
    m.start();
    media.current = m;
    began.current = Date.now();
    active.current = true;
    setRecording(true);
    update(at, { answer: "" });

    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) { setError("This browser cannot transcribe speech. Use Chrome or Edge, or type your answer below."); return; }
    let done = "";
    const listen = () => {
      const r = new SR();
      r.lang = "en-US"; r.continuous = true; r.interimResults = true;
      let current = "";
      r.onresult = (e: any) => {
        current = Array.from(e.results as ArrayLike<any>).map((x) => x[0].transcript).join(" ");
        update(at, { answer: done + current });
      };
      // The browser ends recognition after silence; restart while still recording.
      r.onend = () => { if (current) done += current + " "; if (active.current && rec.current === r) listen(); };
      // Without this, a blocked or offline speech service would restart in a tight loop.
      r.onerror = (e: any) => {
        if (e.error === "no-speech" || e.error === "aborted") return;
        rec.current = null;
        setError("Transcription stopped. The recording continues; type your answer after stopping.");
      };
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
    update(i, { seconds: Math.round((Date.now() - began.current) / 1000) });
  }

  async function submit() {
    setBusy(true); setError("");
    try {
      await api(`/api/attempts/${attemptId}/submit`, { answers: { turns } });
      location.reload();
    } catch (e) { setError((e as Error).message); setBusy(false); }
  }

  if (i < 0)
    return (
      <div className="card intro">
        <h1>{content.title}</h1>
        <p>{content.topic}</p>
        <p className="muted">Parts 1–3 · about 12 minutes · use Chrome or Edge with a microphone</p>
        <p className="muted">Recordings are saved to your account. Your browser may send audio to its speech service to transcribe it. {pronunciation ? "Pronunciation is scored from your audio." : "Pronunciation scoring is not configured, so it will not be scored."}</p>
        <button className="btn" onClick={() => go(0)}>Begin interview</button>
      </div>
    );

  const nav = (
    <div className="palette">
      {steps.map((s, n) => <button key={n} title={`Part ${s.part}`} className={turns[n].answer ? "filled" : ""} onClick={() => go(n)}>{n + 1}</button>)}
      <button onClick={() => go(steps.length)}>✓</button>
    </div>
  );

  if (i >= steps.length)
    return (
      <>
        <div className="card">
          <h1>Review your answers</h1>
          {turns.map((t, n) => (
            <div key={n}>
              <p><b>Part {steps[n].part}: {steps[n].q}</b><br />{t.answer || <span className="muted">No answer</span>}</p>
              {t.file && <audio controls src={`/api/files/${t.file}`} />}
            </div>
          ))}
          <button className="btn" onClick={submit} disabled={busy || uploading > 0 || turns.every((t) => !t.answer)}>
            {uploading ? "Saving recordings…" : busy ? "Claude is marking…" : "Submit for marking"}
          </button>
          {error && <p className="error">{error}</p>}
        </div>
        {nav}
      </>
    );

  return (
    <>
      <div className="card speaking">
        <p className="muted">Part {step.part} · question {i + 1} of {steps.length} · {uploading ? "Saving recording…" : saveState}</p>
        <h2>{step.q}</h2>
        {step.part === 2 && <ul>{content.part2!.points.map((p) => <li key={p}>{p}</li>)}</ul>}
        {preparing && <p className="pill">Preparation time {prepTimer.label}</p>}
        <p>
          <button className="btn" onClick={recording ? stop : start}>{recording ? `■ Stop (${answerTimer.label} left)` : "● Record answer"}</button>
          <button className="tab" onClick={() => say(step.q)} disabled={recording}>Hear question again</button>
        </p>
        {turns[i].file && !recording && <audio controls src={`/api/files/${turns[i].file}`} />}
        <textarea value={turns[i].answer} onChange={(e) => update(i, { answer: e.target.value })} placeholder="Your words appear here" readOnly={recording} />
        {error && <p className="error">{error}</p>}
        <p>
          {i > 0 && <button className="tab" onClick={() => go(i - 1)}>Previous</button>}
          <button className="btn" onClick={() => go(i + 1)}>{i === steps.length - 1 ? "Finish" : "Next question"}</button>
        </p>
      </div>
      {nav}
    </>
  );
}
