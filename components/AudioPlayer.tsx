"use client";
import { useEffect, useRef, useState } from "react";

// Reads a script with the browser's English voices. Lines look like "Speaker: words".
export default function AudioPlayer({ script, once }: { script: string; once: boolean }) {
  const [state, setState] = useState<"idle" | "playing" | "played">("idle");
  const [progress, setProgress] = useState(0);
  const run = useRef(0);

  useEffect(() => {
    speechSynthesis.getVoices();
    return () => { run.current++; speechSynthesis.cancel(); };
  }, []);

  function play() {
    speechSynthesis.cancel();
    const id = ++run.current;
    const english = speechSynthesis.getVoices().filter((v) => v.lang.startsWith("en"));
    const voices = [...english.filter((v) => v.lang === "en-GB"), ...english.filter((v) => v.lang !== "en-GB")];
    const speakers: string[] = [];
    // Short chunks avoid Chrome cutting off long utterances.
    const chunks = script.split("\n").filter(Boolean).flatMap((line) => {
      const [, who = "Narrator", words = line] = line.match(/^([A-Z][\w ]{0,20}):\s*(.*)$/) || [];
      if (!speakers.includes(who)) speakers.push(who);
      const i = speakers.indexOf(who);
      return (words.match(/[^.!?]+[.!?]*/g) || [words]).map((text) => ({ text, i }));
    });
    setState("playing");
    chunks.forEach((c, n) => {
      const u = new SpeechSynthesisUtterance(c.text);
      u.lang = "en-GB";
      if (voices.length) u.voice = voices[c.i % voices.length];
      u.pitch = c.i % 2 ? 1.15 : 0.95;
      u.rate = 0.95;
      u.onend = () => {
        if (run.current !== id) return;
        setProgress((n + 1) / chunks.length);
        if (n === chunks.length - 1) setState("played");
      };
      speechSynthesis.speak(u);
    });
  }

  return (
    <div className="audio">
      <button className="btn" onClick={play} disabled={state === "playing" || (once && state === "played")}>
        {state === "playing" ? "Playing…" : state === "played" ? (once ? "Played" : "Play again") : "▶ Play recording"}
      </button>
      <progress value={progress} max={1} />
    </div>
  );
}
