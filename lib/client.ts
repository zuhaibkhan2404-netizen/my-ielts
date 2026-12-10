"use client";
import { useEffect, useRef, useState } from "react";
import type { Attempt } from "./types";

const KEY = "ielts.history";

export function readHistory(): Attempt[] {
  try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; }
}
export function saveAttempt(a: Omit<Attempt, "at">) {
  try {
    localStorage.setItem(KEY, JSON.stringify([{ ...a, at: new Date().toISOString() }, ...readHistory()].slice(0, 200)));
  } catch {}
}

export async function evaluate<T>(body: object): Promise<T> {
  let code = "";
  try { code = localStorage.getItem("ielts.code") || ""; } catch {}
  const res = await fetch("/api/evaluate", {
    method: "POST",
    headers: { "content-type": "application/json", "x-access-code": code },
    body: JSON.stringify(body),
  });
  if (res.status === 401) {
    const entered = window.prompt("Enter the access code for AI feedback");
    if (entered) {
      try { localStorage.setItem("ielts.code", entered); } catch {}
      return evaluate(body);
    }
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "AI feedback failed. Please try again.");
  return data as T;
}

/** Countdown that starts when `running` is true and calls onEnd once at zero. */
export function useCountdown(seconds: number, running: boolean, onEnd?: () => void) {
  const [left, setLeft] = useState(seconds);
  const end = useRef(onEnd);
  end.current = onEnd;
  useEffect(() => setLeft(seconds), [seconds]);
  useEffect(() => {
    if (!running) return;
    const stopAt = Date.now() + seconds * 1000;
    const id = setInterval(() => {
      const s = Math.max(0, Math.round((stopAt - Date.now()) / 1000));
      setLeft(s);
      if (s === 0) { clearInterval(id); end.current?.(); }
    }, 250);
    return () => clearInterval(id);
  }, [running, seconds]);
  return { left, label: `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}` };
}
