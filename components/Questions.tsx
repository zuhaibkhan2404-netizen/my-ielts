"use client";
import type { Group, Question } from "@/lib/types";

const FIXED: Record<string, string[]> = { tfng: ["TRUE", "FALSE", "NOT GIVEN"], ynng: ["YES", "NO", "NOT GIVEN"] };

export default function GroupView({ group, answers, onChange }: { group: Group; answers: Record<string, string>; onChange: (n: number, v: string) => void }) {
  const input = (q: Question) => {
    const common = { value: answers[q.n] || "", "aria-label": `Question ${q.n}` };
    if (group.type === "gap") return <input {...common} autoComplete="off" spellCheck={false} onChange={(e) => onChange(q.n, e.target.value)} />;
    if (group.type === "matching")
      return (
        <select {...common} onChange={(e) => onChange(q.n, e.target.value)}>
          <option value="">Choose</option>
          {group.options?.map((o) => <option key={o.key} value={o.key}>{o.key}</option>)}
        </select>
      );
    const options = group.type === "mcq" ? q.options! : FIXED[group.type].map((v) => ({ key: v, text: "" }));
    return (
      <div className="choices">
        {options.map((o) => (
          <label key={o.key}>
            <input type="radio" name={`q${q.n}`} checked={answers[q.n] === o.key} onChange={() => onChange(q.n, o.key)} />
            <span><b>{o.key}</b> {o.text}</span>
          </label>
        ))}
      </div>
    );
  };
  const nums = group.questions.map((q) => q.n);
  return (
    <section className="group">
      <h3>{nums.length > 1 ? `Questions ${nums[0]}–${nums[nums.length - 1]}` : `Question ${nums[0]}`}</h3>
      <p className="muted">{group.instructions}</p>
      {group.image && <img src={`/api/files/${group.image}`} alt="Diagram or map for these questions" className="figure" />}
      {group.options && <ul className="options">{group.options.map((o) => <li key={o.key}><b>{o.key}</b> {o.text}</li>)}</ul>}
      {group.table ? (
        <div className="scroll">
          <table>
            <tbody>
              {group.table.map((row, r) => (
                <tr key={r}>
                  {row.map((cell, c) => (
                    <td key={c}>
                      {cell.split(/(\{\d+\})/).map((part, i) => {
                        const q = group.questions.find((x) => `{${x.n}}` === part);
                        return q ? <span key={i} id={`q${q.n}`}><b>{q.n}.</b> {input(q)}</span> : <span key={i}>{part}</span>;
                      })}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        group.questions.map((q) => (
          <div key={q.n} id={`q${q.n}`} className="q">
            <p><b>{q.n}.</b> {q.text}</p>
            {input(q)}
          </div>
        ))
      )}
    </section>
  );
}
