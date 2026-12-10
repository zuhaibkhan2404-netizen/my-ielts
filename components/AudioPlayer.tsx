"use client";
import { useEffect, useRef, useState } from "react";

const RATES = [0.75, 0.9, 1, 1.25];

/** An uploaded recording, or (without one) the script read by the browser's voices. */
export default function AudioPlayer({ file, script, once }: { file?: string; script: string; once: boolean }) {
  const [state, setState] = useState<"idle" | "playing" | "paused" | "played">("idle");
  const [progress, setProgress] = useState(0);
  const [rate, setRate] = useState(1);
  const audio = useRef<HTMLAudioElement>(null);
  const run = useRef(0);
  const at = useRef(0);

  useEffect(() => {
    if (!file) speechSynthesis.getVoices();
    return () => { run.current++; if (!file) speechSynthesis.cancel(); };
  }, [file]);

  // Spoken in short chunks so that pause can resume reliably and Chrome does not cut off.
  function speakFrom(start: number, speed: number) {
    speechSynthesis.cancel();
    const id = ++run.current;
    const english = speechSynthesis.getVoices().filter((v) => v.lang.startsWith("en"));
    const voices = [...english.filter((v) => v.lang === "en-GB"), ...english.filter((v) => v.lang !== "en-GB")];
    const speakers: string[] = [];
    const chunks = script.split("\n").filter(Boolean).flatMap((line) => {
      const [, who = "Narrator", words = line] = line.match(/^([A-Z][\w ]{0,20}):\s*(.*)$/) || [];
      if (!speakers.includes(who)) speakers.push(who);
      const i = speakers.indexOf(who);
      return (words.match(/[^.!?]+[.!?]*/g) || [words]).map((text) => ({ text, i }));
    });
    chunks.slice(start).forEach((c, k) => {
      const n = start + k;
      const u = new SpeechSynthesisUtterance(c.text);
      u.lang = "en-GB";
      if (voices.length) u.voice = voices[c.i % voices.length];
      u.pitch = c.i % 2 ? 1.15 : 0.95;
      u.rate = speed * 0.95;
      u.onend = () => {
        if (run.current !== id) return;
        at.current = n + 1;
        setProgress((n + 1) / chunks.length);
        if (n === chunks.length - 1) { setState("played"); at.current = 0; }
      };
      speechSynthesis.speak(u);
    });
  }

  function toggle() {
    if (state === "playing") {
      if (file) audio.current!.pause();
      else { run.current++; speechSynthesis.cancel(); }
      setState("paused");
    } else {
      if (file) { audio.current!.playbackRate = rate; void audio.current!.play(); }
      else speakFrom(state === "paused" ? at.current : 0, rate);
      setState("playing");
    }
  }

  function changeRate(r: number) {
    setRate(r);
    if (audio.current) audio.current.playbackRate = r;
    else if (state === "playing") speakFrom(at.current, r);
  }

  return (
    <div className="audio">
      <button className="btn" onClick={toggle} disabled={once && state === "played"}>
        {state === "playing" ? "❚❚ Pause" : state === "paused" ? "▶ Resume" : state === "played" ? (once ? "Played" : "↻ Play again") : "▶ Play recording"}
      </button>
      {file && (
        <audio
          ref={audio} src={`/api/files/${file}`} preload="metadata" controls={!once}
          onTimeUpdate={(e) => setProgress(e.currentTarget.currentTime / (e.currentTarget.duration || 1))}
          onEnded={() => setState("played")}
          onPlay={() => setState("playing")}
          onPause={(e) => { if (!e.currentTarget.ended) setState("paused"); }}
        />
      )}
      <progress value={progress} max={1} />
      <label>Speed <select value={rate} onChange={(e) => changeRate(Number(e.target.value))}>{RATES.map((r) => <option key={r} value={r}>{r}×</option>)}</select></label>
    </div>
  );
}
