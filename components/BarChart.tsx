import type { Chart } from "@/lib/types";

const COLORS = ["#2563eb", "#0d9488", "#d97706", "#db2777"];

export default function BarChart({ chart }: { chart: Chart }) {
  const max = Math.max(1, ...chart.series.flatMap((s) => s.values));
  return (
    <figure>
      <figcaption><b>{chart.title}</b> ({chart.unit})</figcaption>
      <div className="legend">{chart.series.map((s, i) => <span key={s.name}><i style={{ background: COLORS[i % 4] }} />{s.name}</span>)}</div>
      {chart.labels.map((label, li) => (
        <div className="chart-row" key={label}>
          <span>{label}</span>
          <div>
            {chart.series.map((s, i) => (
              <div className="chart-bar" key={s.name}><i style={{ width: `${(s.values[li] / max) * 85}%`, background: COLORS[i % 4] }} />{s.values[li]}</div>
            ))}
          </div>
        </div>
      ))}
    </figure>
  );
}
