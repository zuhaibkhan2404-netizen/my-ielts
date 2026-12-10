import { listTests } from "./content";
import { MODULES } from "./types";
import type { SetInfo } from "@/components/Library";

export const PER_BOOK = 4;

// A test is the group of files that share a name, e.g. content/*/test-1.json. Four tests make a book.
export function listSets(): SetInfo[] {
  const all = MODULES.flatMap((module) => listTests(module).map((t) => ({ module, id: t.id, topic: t.topic })));
  return [...new Set(all.map((t) => t.id))]
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
    .map((id, i) => ({ id, number: i + 1, tests: all.filter((t) => t.id === id) }));
}
