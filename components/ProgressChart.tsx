import { cap, Module, MODULES } from "@/lib/types";

const COLORS: Record<Module, string> = { listening: "#2563eb", reading: "#0d9488", writing: "#d97706", speaking: "#db2777" };

/** Band per attempt over time, one line per module. */
export default function ProgressChart({ points }: { points: { module: Module; band: number; at: Date }[] }) {
  if (!points.length) return <p className="muted">Your chart appears after your first completed test.</p>;
  const ordered = [...points].sort((a, b) => +a.at - +b.at).slice(-30);
  const x = (i: number) => (ordered.length === 1 ? 320 : 36 + (i * 590) / (ordered.length - 1));
  const y = (band: number) => 200 - (band / 9) * 185;
  return (
    <figure>
      <div className="legend">{MODULES.map((m) => <span key={m}><i style={{ background: COLORS[m] }} />{cap(m)}</span>)}</div>
      <svg viewBox="0 0 640 220" role="img" aria-label="Band scores over time" width="100%">
        {[0, 3, 5, 7, 9].map((b) => <g key={b}><line x1="30" x2="634" y1={y(b)} y2={y(b)} stroke="#e5e7eb" /><text x="8" y={y(b) + 4} fontSize="11" fill="#6b7280">{b}</text></g>)}
        {MODULES.map((m) => {
          const mine = ordered.map((p, i) => ({ ...p, i })).filter((p) => p.module === m);
          return (
            <g key={m} stroke={COLORS[m]} fill={COLORS[m]}>
              <polyline fill="none" strokeWidth="2" points={mine.map((p) => `${x(p.i)},${y(p.band)}`).join(" ")} />
              {mine.map((p) => <circle key={p.i} cx={x(p.i)} cy={y(p.band)} r="4"><title>{`${cap(m)} band ${p.band}`}</title></circle>)}
            </g>
          );
        })}
      </svg>
    </figure>
  );
}
