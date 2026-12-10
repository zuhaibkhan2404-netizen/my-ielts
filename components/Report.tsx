import type { Criterion, Fix, Result, TaskReport, Vocab } from "@/lib/types";
import { ApiButton } from "./Actions";

const List = ({ title, items }: { title: string; items: string[] }) =>
  items.length ? <><h4>{title}</h4><ul>{items.map((x, i) => <li key={i}>{x}</li>)}</ul></> : null;

function Criteria({ items }: { items: Criterion[] }) {
  return (
    <>
      <div className="score">{items.map((c) => <div key={c.name}><b>{c.band}</b><span>{c.name}</span></div>)}</div>
      {items.map((c) => (
        <details key={c.name} className="card">
          <summary><b>{c.name}: {c.band}</b></summary>
          <p>{c.explanation}</p>
          <List title="Strengths" items={c.strengths} />
          <List title="Weaknesses" items={c.weaknesses} />
          <List title="Examples from your answer" items={c.examples} />
          <List title="Recommendations" items={c.recommendations} />
        </details>
      ))}
    </>
  );
}

function Language({ grammar, vocabulary }: { grammar: Fix[]; vocabulary: Vocab }) {
  return (
    <>
      <div className="card">
        <h3>Grammar and sentence corrections ({grammar.length})</h3>
        {grammar.map((g, i) => (
          <p key={i}><span className="tag">{g.category}</span><br />Original: <del>{g.original}</del><br />Corrected: <ins>{g.corrected}</ins><br /><span className="muted">{g.explanation}</span></p>
        ))}
      </div>
      <div className="card">
        <h3>Vocabulary</h3>
        <p>{vocabulary.summary}</p>
        {vocabulary.suggestions.map((v, i) => <p key={i}><b>{v.word}</b> → <ins>{v.better}</ins><br /><span className="muted">{v.why}</span></p>)}
      </div>
    </>
  );
}

function Task({ t, n, attemptId, own }: { t: TaskReport; n: number; attemptId: number; own: boolean }) {
  return (
    <section>
      <h2>Task {n}: estimated band {t.band} <small className="muted">({t.words} words)</small></h2>
      <Criteria items={t.criteria} />
      <Language grammar={t.grammar} vocabulary={t.vocabulary} />
      <div className="card">
        <h3>Structure</h3>
        {(["introduction", "body", "support", "conclusion", "development"] as const).map((k) => (
          <p key={k}><b>{{ introduction: "Introduction", body: "Body paragraphs", support: "Examples and arguments", conclusion: "Conclusion", development: "Logical development" }[k]}:</b> {t.structure[k]}</p>
        ))}
        <List title="Areas to improve" items={t.improvements} />
      </div>
      <div className="card">
        {t.sample ? <><h3>Improved sample</h3>{t.sample.split("\n").map((p, i) => <p key={i}>{p}</p>)}</>
          : own && <ApiButton url={`/api/attempts/${attemptId}/extra`} body={{ kind: "sample", task: n }} busyText="Claude is writing…">Show an improved sample</ApiButton>}
      </div>
    </section>
  );
}

export default function Report({ result, attemptId, own }: { result: Result; attemptId: number; own: boolean }) {
  const s = result.speaking;
  return (
    <>
      <p className="notice card">These are AI estimates for practice, not official IELTS results.</p>
      {result.tasks?.map((t, i) => <Task key={i} t={t} n={i + 1} attemptId={attemptId} own={own} />)}
      {s && (
        <>
          <Criteria items={s.criteria} />
          <div className="card">
            <h3>Pronunciation</h3>
            {s.pronunciation.status === "assessed" ? (
              <>
                <p>Scored from your audio (Azure Speech, out of 100): overall <b>{s.pronunciation.score}</b>, accuracy {s.pronunciation.accuracy}, fluency {s.pronunciation.fluency}. This is not converted into an IELTS band.</p>
                {s.pronunciation.words!.length > 0 && <p>Practise these words: {s.pronunciation.words!.join(", ")}</p>}
              </>
            ) : (
              <p className="muted">Not assessed. {s.pronunciation.status === "not_configured" ? "Audio pronunciation analysis is not configured." : "The audio could not be analysed."} The band above uses the other three criteria only.</p>
            )}
          </div>
          <div className="card">
            <h3>Fluency</h3><p>{s.fluency}</p>
            <h3>Repetition and hesitation</h3><p>{s.repetition}</p>
            <List title="Strengths" items={s.strengths} />
            <List title="Weaknesses" items={s.weaknesses} />
            <List title="Areas to improve" items={s.improvements} />
            {s.expressions.length > 0 && <h4>More natural expressions</h4>}
            {s.expressions.map((e, i) => <p key={i}>Instead of “{e.instead}”, say <ins>“{e.say}”</ins></p>)}
          </div>
          <Language grammar={s.grammar} vocabulary={s.vocabulary} />
          <details className="card"><summary>A stronger Part 2 answer</summary><p>{s.sample}</p></details>
        </>
      )}
    </>
  );
}
