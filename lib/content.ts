import fs from "node:fs";
import path from "node:path";
import type { Module, ObjectiveTest, WritingTest, SpeakingTest, QType } from "./types";

type Of<M extends Module> = M extends "writing" ? WritingTest : M extends "speaking" ? SpeakingTest : ObjectiveTest;

// Every JSON file in content/<module>/ is picked up automatically.
export function listTests<M extends Module>(module: M): Of<M>[] {
  const dir = path.join(process.cwd(), "content", module);
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
    .map((f) => ({ ...JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")), id: f.replace(".json", "") }));
}

export function getTest<M extends Module>(module: M, id: string): Of<M> | undefined {
  return listTests(module).find((t) => t.id === id);
}

export const DRILLS: Record<QType, string> = {
  tfng: "True / False / Not Given",
  ynng: "Yes / No / Not Given",
  mcq: "Multiple choice",
  gap: "Completion (notes, sentences, summary)",
  matching: "Matching (headings, information, features)",
};
