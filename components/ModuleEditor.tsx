"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { api, upload } from "@/lib/client";
import { Content, Group, Module, QTYPES, QType, Section } from "@/lib/types";

const lines = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean);
const toOptions = (s: string) => lines(s).map((l) => { const [key, ...rest] = l.split("|"); return { key: key.trim(), text: rest.join("|").trim() }; });
const fromOptions = (o: { key: string; text: string }[] = []) => o.map((x) => `${x.key} | ${x.text}`).join("\n");

function Field({ label, value, onChange, area }: { label: string; value: string; onChange: (v: string) => void; area?: boolean }) {
  // Local text state keeps typing smooth when the parent stores a parsed form (lists, tables).
  const [text, setText] = useState(value);
  const props = { value: text, onChange: (e: { target: { value: string } }) => { setText(e.target.value); onChange(e.target.value); } };
  return <label>{label}{area ? <textarea {...props} /> : <input {...props} />}</label>;
}

function File({ label, value, accept, onChange }: { label: string; value?: string; accept: string; onChange: (id?: string) => void }) {
  const [status, setStatus] = useState("");
  return (
    <label>{label}
      <input type="file" accept={accept} onChange={async (e) => {
        const f = e.target.files?.[0];
        if (!f) return;
        setStatus("Uploading…");
        try { onChange(await upload(f, f.name, "content")); setStatus("Uploaded"); }
        catch (err) { setStatus((err as Error).message); }
      }} />
      {value && <span><a href={`/api/files/${value}`} target="_blank">View current file</a> <button type="button" className="link danger" onClick={() => onChange(undefined)}>Remove</button></span>}
      <span className="muted"> {status}</span>
    </label>
  );
}

const blank = (module: Module): Content => {
  const base = { title: "", topic: "" };
  if (module === "writing") return { ...base, minutes: 60, task1: { prompt: "" }, task2: { prompt: "" } };
  if (module === "speaking") return { ...base, part1: [], part2: { cue: "", points: [] }, part3: [] };
  return { ...base, minutes: module === "reading" ? 60 : 30, sections: Array.from({ length: module === "reading" ? 3 : 4 }, (_, i) => ({ title: `${module === "reading" ? "Passage" : "Part"} ${i + 1}`, text: "", groups: [] })) };
};

export default function ModuleEditor({ testId, module, initial, published, moduleId }: { testId: number; module: Module; initial: Content | null; published: boolean; moduleId?: number }) {
  const router = useRouter();
  const [c, setC] = useState<Content>(initial ?? blank(module));
  const [version, setVersion] = useState(0); // remounts fields after an import or a structural change
  const [licensed, setLicensed] = useState(false);
  const [message, setMessage] = useState("");
  const [json, setJson] = useState("");
  const patch = (p: Partial<Content>) => setC((x) => ({ ...x, ...p }));
  const restructure = (next: Content) => { setC(next); setVersion((v) => v + 1); };

  const section = (i: number, p: Partial<Section>) => setC((x) => ({ ...x, sections: x.sections!.map((s, k) => (k === i ? { ...s, ...p } : s)) }));
  const group = (i: number, g: number, p: Partial<Group>) => setC((x) => ({ ...x, sections: x.sections!.map((s, k) => (k === i ? { ...s, groups: s.groups.map((y, j) => (j === g ? { ...y, ...p } : y)) } : s)) }));

  /** Keeps numbering 1..n after adding or removing questions. */
  const renumber = (next: Content) => {
    let n = 0;
    return { ...next, sections: next.sections!.map((s) => ({ ...s, groups: s.groups.map((g) => ({ ...g, questions: g.questions.map((q) => ({ ...q, n: ++n })) })) })) };
  };
  const setGroups = (i: number, groups: Group[]) => restructure(renumber({ ...c, sections: c.sections!.map((s, k) => (k === i ? { ...s, groups } : s)) }));

  async function save(publish: boolean) {
    setMessage("Saving…");
    try {
      const r = await api<{ warnings: string[] }>("/api/admin", { action: "saveModule", testId, module, content: c, publish, licensed });
      setMessage(`${publish ? "Published" : "Saved as draft"}.${r.warnings.length ? ` Check: ${r.warnings.slice(0, 5).join("; ")}` : ""}`);
      router.refresh();
    } catch (e) { setMessage((e as Error).message); }
  }

  return (
    <div className="form">
      <details className="card">
        <summary>Import from a JSON file</summary>
        <p className="muted">Same format as the files in <code>content/</code> and the output of <code>npm run generate</code>. Only import material you may publish.</p>
        <input type="file" accept="application/json" onChange={async (e) => setJson((await e.target.files?.[0]?.text()) ?? "")} />
        <textarea value={json} onChange={(e) => setJson(e.target.value)} placeholder="…or paste JSON here" />
        <button className="tab" onClick={() => { try { restructure(JSON.parse(json)); setMessage("Imported. Review it, then save."); } catch { setMessage("That is not valid JSON."); } }}>Load into editor</button>
      </details>

      <div key={version}>
        <div className="card">
          <Field label="Title" value={c.title} onChange={(title) => patch({ title })} />
          <Field label="Topic (shown in the library)" value={c.topic} onChange={(topic) => patch({ topic })} />
          {module !== "speaking" && <Field label="Duration in minutes" value={String(c.minutes ?? "")} onChange={(v) => patch({ minutes: Number(v) || undefined })} />}
          {module === "listening" && <label><input type="checkbox" checked={c.playOnce !== false} onChange={(e) => patch({ playOnce: e.target.checked })} /> Exam mode: each recording plays once</label>}
          {(module === "listening" || module === "reading") && (
            <Field label="Band table for this test only (score:band, comma separated; blank = site default)" value={(c.bandTable ?? []).map((r) => r.join(":")).join(", ")}
              onChange={(v) => { const t = v.split(",").map((x) => x.split(":").map(Number)).filter((r) => r.length === 2 && r.every(Number.isFinite)) as [number, number][]; patch({ bandTable: t.length ? t : undefined }); }} />
          )}
        </div>

        {module === "writing" && (
          <div className="card">
            <Field area label="Task 1 question" value={c.task1?.prompt ?? ""} onChange={(prompt) => patch({ task1: { ...c.task1, prompt } })} />
            <File label="Task 1 chart, map or diagram" accept="image/*" value={c.task1?.image} onChange={(image) => patch({ task1: { ...c.task1!, image } })} />
            <Field area label="Task 2 question" value={c.task2?.prompt ?? ""} onChange={(prompt) => patch({ task2: { prompt } })} />
          </div>
        )}
        {module === "speaking" && (
          <div className="card">
            <Field area label="Part 1 questions (one per line)" value={(c.part1 ?? []).join("\n")} onChange={(v) => patch({ part1: lines(v) })} />
            <Field label="Part 2 cue card" value={c.part2?.cue ?? ""} onChange={(cue) => patch({ part2: { points: [], ...c.part2, cue } })} />
            <Field area label="Cue card points (one per line)" value={(c.part2?.points ?? []).join("\n")} onChange={(v) => patch({ part2: { cue: "", ...c.part2, points: lines(v) } })} />
            <Field area label="Part 3 questions (one per line)" value={(c.part3 ?? []).join("\n")} onChange={(v) => patch({ part3: lines(v) })} />
          </div>
        )}

        {c.sections?.map((s, i) => (
          <details key={i} className="card">
            <summary><b>{s.title || `Section ${i + 1}`}</b> ({s.groups.reduce((n, g) => n + g.questions.length, 0)} questions)</summary>
            <Field label="Heading" value={s.title} onChange={(title) => section(i, { title })} />
            <Field area label={module === "reading" ? "Passage (blank line between paragraphs)" : "Transcript (lines like “Speaker: words”; read aloud if no audio is uploaded)"} value={s.text} onChange={(text) => section(i, { text })} />
            {module === "listening" && <File label="Audio recording" accept="audio/*" value={s.audio} onChange={(audio) => section(i, { audio })} />}
            <File label="Picture for this section (optional)" accept="image/*" value={s.image} onChange={(image) => section(i, { image })} />
            {s.groups.map((g, j) => (
              <div key={j} className="module">
                <p><b>{QTYPES[g.type]}</b> <button type="button" className="link danger" onClick={() => setGroups(i, s.groups.filter((_, k) => k !== j))}>Delete group</button></p>
                <Field label="Instructions" value={g.instructions} onChange={(instructions) => group(i, j, { instructions })} />
                {g.type === "matching" && <Field area label="Choices (one per line: A | text)" value={fromOptions(g.options)} onChange={(v) => group(i, j, { options: toOptions(v) })} />}
                <File label="Map or diagram (optional)" accept="image/*" value={g.image} onChange={(image) => group(i, j, { image })} />
                {g.type === "gap" && <Field area label="Table layout (optional; cells split by |, put {5} where question 5 goes)" value={(g.table ?? []).map((r) => r.join(" | ")).join("\n")}
                  onChange={(v) => group(i, j, { table: lines(v).length ? lines(v).map((l) => l.split("|").map((x) => x.trim())) : undefined })} />}
                {g.questions.map((q, k) => {
                  const edit = (p: object) => setC((x) => ({ ...x, sections: x.sections!.map((sec, a) => (a === i ? { ...sec, groups: sec.groups.map((gr, b) => (b === j ? { ...gr, questions: gr.questions.map((y, d) => (d === k ? { ...y, ...p } : y)) } : gr)) } : sec)) }));
                  return (
                    <div key={k} className="card">
                      <p><b>Question {q.n}</b> <button type="button" className="link danger" onClick={() => setGroups(i, s.groups.map((gr, b) => (b === j ? { ...gr, questions: gr.questions.filter((_, d) => d !== k) } : gr)))}>Delete</button></p>
                      <Field label="Question text" value={q.text} onChange={(text) => edit({ text })} />
                      {g.type === "mcq" && <Field area label="Options (one per line: A | text)" value={fromOptions(q.options)} onChange={(v) => edit({ options: toOptions(v) })} />}
                      <Field label={g.type === "gap" ? "Answer key (separate accepted spellings with |)" : "Answer key (TRUE, NOT GIVEN, A, ii…)"} value={[q.answer ?? []].flat().join("|")}
                        onChange={(v) => edit({ answer: g.type === "gap" ? v.split("|").map((x) => x.trim()).filter(Boolean) : v.trim() })} />
                      <Field label="Explanation (optional)" value={q.explanation ?? ""} onChange={(explanation) => edit({ explanation: explanation || undefined })} />
                    </div>
                  );
                })}
                <button type="button" className="tab" onClick={() => setGroups(i, s.groups.map((gr, b) => (b === j ? { ...gr, questions: [...gr.questions, { n: 0, text: "", answer: "" }] } : gr)))}>Add question</button>
              </div>
            ))}
            <p>Add question group: {(Object.keys(QTYPES) as QType[]).map((type) => <button type="button" key={type} className="tab" onClick={() => setGroups(i, [...s.groups, { type, instructions: "", questions: [{ n: 0, text: "", answer: "" }] }])}>{QTYPES[type]}</button>)}</p>
          </details>
        ))}
      </div>

      <div className="card">
        <label><input type="checkbox" checked={licensed} onChange={(e) => setLicensed(e.target.checked)} /> I own this content or have permission (a licence) to publish it.</label>
        <button className="btn" onClick={() => save(true)}>Save and publish</button>
        <button className="tab" onClick={() => save(false)}>Save as draft{published ? " (unpublishes)" : ""}</button>
        {moduleId && <button className="link danger" onClick={async () => {
          if (message !== "Click delete again to confirm.") return setMessage("Click delete again to confirm.");
          await api("/api/admin", { action: "deleteModule", id: moduleId }); location.assign("/admin");
        }}>Delete module</button>}
        <p role="status">{message}</p>
      </div>
    </div>
  );
}
