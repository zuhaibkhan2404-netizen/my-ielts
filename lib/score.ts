import type { ObjectiveTest, Question } from "./types";

const norm = (s: string) => s.toLowerCase().replace(/[.,'’]/g, "").replace(/\s+/g, " ").trim();

export const allQuestions = (t: ObjectiveTest) => t.sections.flatMap((s) => s.groups.flatMap((g) => g.questions));

export const isCorrect = (q: Question, given = "") =>
  [q.answer].flat().some((a) => norm(a) === norm(given));

// Approximate conversion out of 40. Real boundaries move slightly between test versions.
const TABLE = {
  listening: [[39, 9], [37, 8.5], [35, 8], [32, 7.5], [30, 7], [26, 6.5], [23, 6], [18, 5.5], [16, 5], [13, 4.5], [10, 4], [8, 3.5], [6, 3], [4, 2.5]],
  reading: [[39, 9], [37, 8.5], [35, 8], [33, 7.5], [30, 7], [27, 6.5], [23, 6], [19, 5.5], [15, 5], [13, 4.5], [10, 4], [8, 3.5], [6, 3], [4, 2.5]],
};

export function bandFor(module: "reading" | "listening", correct: number, total: number) {
  const scaled = Math.round((correct / total) * 40);
  return TABLE[module].find(([min]) => scaled >= min)?.[1] ?? (scaled ? 2 : 0);
}

export const roundBand = (x: number) => Math.round(x * 2) / 2;
