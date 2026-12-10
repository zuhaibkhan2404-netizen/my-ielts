import type { Answers, BandTable, Content, Question, Row } from "./types";

// Approximate conversions out of 40: [minimum raw score, band]. Editable in Admin, and per test.
export const DEFAULT_TABLES: Record<"listening" | "reading", BandTable> = {
  listening: [[39, 9], [37, 8.5], [35, 8], [32, 7.5], [30, 7], [26, 6.5], [23, 6], [18, 5.5], [16, 5], [13, 4.5], [10, 4], [8, 3.5], [6, 3], [4, 2.5], [1, 2]],
  reading: [[39, 9], [37, 8.5], [35, 8], [33, 7.5], [30, 7], [27, 6.5], [23, 6], [19, 5.5], [15, 5], [13, 4.5], [10, 4], [8, 3.5], [6, 3], [4, 2.5], [1, 2]],
};

export function bandFor(table: BandTable, correct: number, total: number) {
  const scaled = total ? Math.round((correct / total) * 40) : 0;
  return [...table].sort((a, b) => b[0] - a[0]).find(([min]) => scaled >= min)?.[1] ?? 0;
}

/** IELTS rounding to the nearest half band (.25 and .75 round up). */
export const roundBand = (x: number) => Math.round(x * 2) / 2;
export const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / (xs.length || 1);
/** Overall band only when all four module bands exist. */
export const overallBand = (bands: (number | null | undefined)[]) =>
  bands.length === 4 && bands.every((b) => b != null) ? roundBand(mean(bands as number[])) : null;

const norm = (s: string) => s.toLowerCase().replace(/[.,'’]/g, "").replace(/\s+/g, " ").trim();
export const isCorrect = (q: Question, given = "") => [q.answer ?? []].flat().some((a) => norm(a) === norm(given));
export const questionsOf = (c: Content) => (c.sections ?? []).flatMap((s) => s.groups.flatMap((g) => g.questions));

/** The sentence of the source that contains a completion answer, as a passage reference. */
function reference(text: string, answers: string[]) {
  const sentences = text.split(/(?<=[.!?])\s+|\n/);
  for (const a of answers) {
    const re = new RegExp(`(^|\\W)${a.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}($|\\W)`, "i");
    const hit = sentences.find((s) => re.test(s));
    if (hit) return hit.trim();
  }
}

export function mark(content: Content, answers: Answers): Row[] {
  return (content.sections ?? []).flatMap((s, i) =>
    s.groups.flatMap((g) =>
      g.questions.map((q): Row => {
        const given = (answers.q?.[q.n] ?? "").trim();
        const accepted = [q.answer ?? []].flat();
        return {
          n: q.n, type: g.type, part: i + 1, text: q.text, given,
          correct: accepted.join(" / "),
          status: !given ? "unanswered" : isCorrect(q, given) ? "correct" : "incorrect",
          explanation: q.explanation,
          reference: g.type === "gap" ? reference(s.text, accepted) : undefined,
        };
      }),
    ),
  );
}

/** Content that is safe to send to a student before submission: no answer keys or explanations. */
export function publicContent(c: Content): Content {
  return {
    ...c,
    bandTable: undefined,
    sections: c.sections?.map((s) => ({
      ...s,
      // A recorded test needs no transcript; browser-voice tests need the script to speak it.
      text: s.audio ? "" : s.text,
      groups: s.groups.map((g) => ({ ...g, questions: g.questions.map(({ n, text, options }) => ({ n, text, options })) })),
    })),
  };
}
