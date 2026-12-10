// Returns a list of problems in one test. Used by `npm run check` and the generator.
export function validate(module, t) {
  const errors = [];
  if (module === "writing") {
    if (!t.task1?.prompt || !t.task2?.prompt) errors.push("missing task prompt");
    for (const s of t.task1?.chart?.series ?? []) if (s.values.length !== t.task1.chart.labels.length) errors.push(`series ${s.name} length mismatch`);
    return errors;
  }
  if (module === "speaking") {
    if (!t.part1?.length || !t.part2?.cue || !t.part3?.length) errors.push("missing a speaking part");
    return errors;
  }
  let n = 0;
  for (const s of t.sections ?? []) {
    const source = s.text.toLowerCase().replace(/,/g, "");
    for (const g of s.groups) {
      for (const q of g.questions) {
        if (q.n !== ++n) errors.push(`question number ${q.n}, expected ${n}`);
        const answers = [q.answer ?? []].flat().filter(Boolean);
        if (!answers.length) { errors.push(`Q${q.n}: no answer in the key`); continue; }
        const keys = g.type === "tfng" ? ["TRUE", "FALSE", "NOT GIVEN"] : g.type === "ynng" ? ["YES", "NO", "NOT GIVEN"]
          : g.type === "mcq" ? q.options?.map((o) => o.key) : g.type === "matching" ? g.options?.map((o) => o.key) : null;
        if (keys && !keys.includes(answers[0])) errors.push(`Q${q.n}: answer ${answers[0]} is not an option`);
        // Spelled-out letters (S, I, D...) have commas removed above.
        if (g.type === "gap" && source && !answers.some((a) => source.includes(a.toLowerCase().replace(/,/g, "")))) errors.push(`Q${q.n}: "${answers[0]}" not found in the text`);
      }
    }
  }
  if (n !== 40) errors.push(`${n} questions instead of 40`);
  return errors;
}

/** Warnings do not block publishing; everything else does. */
export const isWarning = (e) => e.includes("instead of 40") || e.includes("not found in the text");
