export type Graded = {
  band: number;
  criteria: { name: string; band: number; comment: string }[];
  strengths: string[];
  improvements: string[];
  corrections: { original: string; better: string; why: string }[];
  modelAnswer: string;
};

export default function Feedback({ title, data }: { title: string; data: Graded }) {
  return (
    <div className="card result">
      <h2>{title}: band {data.band}</h2>
      {data.criteria.map((c) => <p key={c.name}><b>{c.name}: {c.band}</b><br />{c.comment}</p>)}
      <h3>Strengths</h3>
      <ul>{data.strengths.map((s, i) => <li key={i}>{s}</li>)}</ul>
      <h3>Improve next</h3>
      <ul>{data.improvements.map((s, i) => <li key={i}>{s}</li>)}</ul>
      {data.corrections.length > 0 && <h3>Corrections</h3>}
      {data.corrections.map((c, i) => <p key={i}><del>{c.original}</del> → <ins>{c.better}</ins><br /><span className="muted">{c.why}</span></p>)}
      <details><summary>Model answer</summary>{data.modelAnswer.split("\n").map((p, i) => <p key={i}>{p}</p>)}</details>
    </div>
  );
}
