"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client";
import { BandTable, cap, MODULES } from "@/lib/types";

export type AdminBook = { id: number; title: string; published: boolean; tests: { id: number; number: number; published: boolean; modules: { id: number; module: string; published: boolean }[] }[] };

function useAdmin() {
  const router = useRouter();
  const [error, setError] = useState("");
  const run = async (body: object) => {
    setError("");
    try { await api("/api/admin", body); router.refresh(); return true; }
    catch (e) { setError((e as Error).message); return false; }
  };
  return { run, error };
}

/** Two clicks to delete, so nothing disappears by accident. */
function Delete({ onConfirm }: { onConfirm: () => void }) {
  const [armed, setArmed] = useState(false);
  return <button className="link danger" onClick={() => (armed ? onConfirm() : setArmed(true))} onBlur={() => setArmed(false)}>{armed ? "Click again to delete" : "Delete"}</button>;
}

export function Books({ books }: { books: AdminBook[] }) {
  const { run, error } = useAdmin();
  const [title, setTitle] = useState("");
  return (
    <>
      <div className="card">
        <input placeholder="New book title" value={title} onChange={(e) => setTitle(e.target.value)} />{" "}
        <button className="btn" disabled={!title.trim()} onClick={async () => (await run({ action: "addBook", title })) && setTitle("")}>Add book (4 tests)</button>
        {error && <p className="error">{error}</p>}
      </div>
      {books.map((b) => (
        <details key={b.id} className="card">
          <summary><b>{b.title}</b> <span className="tag">{b.published ? "Visible to students" : "Hidden"}</span></summary>
          <p>
            <button className="tab" onClick={() => run({ action: "publishBook", id: b.id, published: !b.published })}>{b.published ? "Hide book" : "Show to students"}</button>
            <button className="tab" onClick={() => run({ action: "addTest", bookId: b.id })}>Add test</button>
            <Delete onConfirm={() => run({ action: "deleteBook", id: b.id })} />
          </p>
          <div className="scroll">
            <table>
              <tbody>
                {b.tests.map((t) => (
                  <tr key={t.id}>
                    <td><b>Test {t.number}</b></td>
                    {MODULES.map((name) => {
                      const m = t.modules.find((x) => x.module === name);
                      return <td key={name}><Link href={`/admin/module/${t.id}?module=${name}`}>{cap(name)}</Link><br /><small className="muted">{m ? (m.published ? "Published" : "Draft") : "Empty"}</small></td>;
                    })}
                    <td><button className="link" onClick={() => run({ action: "publishTest", id: t.id, published: !t.published })}>{t.published ? "Disable" : "Enable"}</button></td>
                    <td><Delete onConfirm={() => run({ action: "deleteTest", id: t.id })} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      ))}
    </>
  );
}

const toText = (t: BandTable) => t.map((r) => r.join(":")).join(", ");
const toTable = (s: string) => s.split(",").map((x) => x.split(":").map(Number)).filter((r) => r.length === 2 && r.every(Number.isFinite));

export function Settings({ model, dailyAiLimit, dailyAiTotal, tables, keys }: { model: string; dailyAiLimit: number; dailyAiTotal: number; tables: Record<"listening" | "reading", BandTable>; keys: { claude: boolean; azure: boolean } }) {
  const { run, error } = useAdmin();
  const [saved, setSaved] = useState(false);
  return (
    <form className="card form" onSubmit={async (e) => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
      setSaved(await run({ action: "settings", model: f.model, dailyAiLimit: f.limit, dailyAiTotal: f.total, bandTables: { listening: toTable(f.listening), reading: toTable(f.reading) } }));
    }}>
      <h2>AI and scoring settings</h2>
      <p>Claude API key: <b>{keys.claude ? "configured" : "missing (set ANTHROPIC_API_KEY on the server)"}</b><br />Pronunciation (Azure Speech): <b>{keys.azure ? "configured" : "not configured (optional)"}</b></p>
      <label>Claude model (blank = default)<input name="model" defaultValue={model} /></label>
      <label>AI evaluations per visitor per day<input name="limit" type="number" defaultValue={dailyAiLimit} min={0} /></label>
      <label>AI evaluations for the whole site per day<input name="total" type="number" defaultValue={dailyAiTotal} min={0} /></label>
      <label>Listening band table (minimum score out of 40 : band)<textarea name="listening" defaultValue={toText(tables.listening)} /></label>
      <label>Academic Reading band table<textarea name="reading" defaultValue={toText(tables.reading)} /></label>
      {error && <p className="error">{error}</p>}
      <button className="btn">Save settings</button> {saved && <span className="ok-text">Saved</span>}
    </form>
  );
}
