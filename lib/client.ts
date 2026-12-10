"use client";
import { useEffect, useRef, useState } from "react";

export async function api<T = any>(url: string, body?: unknown, method = "POST"): Promise<T> {
  const res = await fetch(url, { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body ?? {}) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Request failed. Check your connection and retry.");
  return data as T;
}

const CHUNK = 3 * 1024 * 1024;
export async function upload(blob: Blob, name: string, purpose: "content" | "recording"): Promise<string> {
  const { id } = await api<{ id: string }>("/api/files", { name, mime: blob.type || "application/octet-stream", purpose });
  for (let i = 0; i * CHUNK < blob.size; i++) {
    const res = await fetch(`/api/files/${id}?idx=${i}`, { method: "PUT", body: blob.slice(i * CHUNK, (i + 1) * CHUNK) });
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || "Upload failed.");
  }
  return id;
}

/** Saves `value` shortly after it changes while `active`. */
export function useAutosave(attemptId: number, value: unknown, active: boolean) {
  const [state, setState] = useState("Saved");
  const first = useRef(true);
  const json = JSON.stringify(value);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (!active) return;
    setState("Saving…");
    const t = setTimeout(() => {
      api(`/api/attempts/${attemptId}`, { answers: JSON.parse(json) }, "PATCH").then(() => setState("Saved"), () => setState("Not saved"));
    }, 800);
    return () => clearTimeout(t);
  }, [json, active, attemptId]);
  return state;
}

/** Countdown from `seconds` while `running`; calls onEnd once at zero. */
export function useCountdown(seconds: number, running: boolean, onEnd?: () => void) {
  const [left, setLeft] = useState(seconds);
  const end = useRef(onEnd);
  end.current = onEnd;
  useEffect(() => setLeft(seconds), [seconds]);
  useEffect(() => {
    if (!running) return;
    const stopAt = Date.now() + seconds * 1000;
    const tick = () => {
      const s = Math.max(0, Math.round((stopAt - Date.now()) / 1000));
      setLeft(s);
      if (s === 0) { clearInterval(id); end.current?.(); }
    };
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [running, seconds]);
  return { left, label: `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}` };
}
