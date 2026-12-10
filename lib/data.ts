import { one, q } from "./db";
import { HttpError } from "./api";
import { overallBand, roundBand, mean } from "./score";
import { Module, MODULES, QTYPES, QType, Result } from "./types";
import type { User } from "./auth";

export type AttemptRow = {
  id: number; user_id: number; module_id: number | null; module: Module; book_title: string; test_number: number;
  status: "in_progress" | "evaluating" | "completed" | "failed"; raw: number | null; total: number | null; band: number | null;
  started_at: Date; submitted_at: Date | null; result: Result | null;
};

export async function attemptFor(id: string | number, user: User, { write = false } = {}) {
  const a = await one<AttemptRow & { content: any; answers: any; updated_at: Date }>("select * from attempts where id = $1", [Number(id) || 0]);
  if (!a || (a.user_id !== user.id && (write || user.role !== "admin"))) throw new HttpError(404, "Attempt not found.");
  return a;
}

export const history = (userId: number) =>
  q<AttemptRow>(
    "select id, user_id, module_id, module, book_title, test_number, status, raw, total, band, started_at, submitted_at, result from attempts where user_id = $1 order by coalesce(submitted_at, started_at) desc",
    [userId],
  );

export type ModuleRow = { id: number; module: Module; test_id: number; number: number; book_id: number; book_title: string; position: number; topic: string };

/** Everything a student may take. */
export const publishedModules = () =>
  q<ModuleRow>(
    `select m.id, m.module, t.id as test_id, t.number, b.id as book_id, b.title as book_title, b.position, m.content->>'topic' as topic
     from modules m join tests t on t.id = m.test_id join books b on b.id = t.book_id
     where m.published and t.published and b.published order by b.position, b.id, t.number`,
  );

export function stats(attempts: AttemptRow[], modules: ModuleRow[]) {
  const done = attempts.filter((a) => a.status === "completed" && a.band != null);
  const averages = MODULES.map((m) => {
    const bands = done.filter((a) => a.module === m).map((a) => a.band!);
    return bands.length ? roundBand(mean(bands)) : null;
  });

  const types = new Map<QType, { right: number; all: number }>();
  const criteria = new Map<string, number[]>();
  for (const a of done) {
    for (const r of a.result?.rows ?? []) {
      const t = types.get(r.type) ?? { right: 0, all: 0 };
      types.set(r.type, { right: t.right + (r.status === "correct" ? 1 : 0), all: t.all + 1 });
    }
    for (const c of [...(a.result?.tasks?.flatMap((t) => t.criteria) ?? []), ...(a.result?.speaking?.criteria ?? [])]) {
      const name = `${a.module === "writing" ? "Writing" : "Speaking"}: ${c.name}`;
      criteria.set(name, [...(criteria.get(name) ?? []), c.band]);
    }
  }
  const weaknesses = [
    ...[...types].map(([type, v]) => ({ name: QTYPES[type], score: v.right / v.all, note: `${v.right} of ${v.all} correct`, href: `/drills/${type}` })),
    ...[...criteria].map(([name, bands]) => ({ name, score: mean(bands) / 9, note: `average band ${roundBand(mean(bands))}`, href: "/history" })),
  ].sort((a, b) => a.score - b.score).slice(0, 4);

  // Next practice: an untaken test from the weakest (or never tried) module, picked at random.
  const taken = new Set(attempts.map((a) => a.module_id));
  const order = MODULES.map((m, i) => ({ m, avg: averages[i] ?? -1 })).sort((a, b) => a.avg - b.avg);
  let next: ModuleRow | undefined;
  for (const { m } of order) {
    const open = modules.filter((x) => x.module === m && !taken.has(x.id));
    if (open.length) { next = open[Math.floor(Math.random() * open.length)]; break; }
  }
  return { done, averages, overall: overallBand(averages), weaknesses, next };
}
