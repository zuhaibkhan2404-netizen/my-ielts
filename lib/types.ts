export const MODULES = ["listening", "reading", "writing", "speaking"] as const;
export type Module = (typeof MODULES)[number];

export type QType = "tfng" | "ynng" | "mcq" | "gap" | "matching";
export type Question = { n: number; text: string; answer: string | string[]; options?: Option[] };
export type Option = { key: string; text: string };
export type Group = { type: QType; instructions: string; options?: Option[]; questions: Question[] };

export type Section = { title: string; text: string; groups: Group[] };
export type ObjectiveTest = { id: string; title: string; topic: string; minutes: number; sections: Section[] };

export type Chart = { title: string; unit: string; labels: string[]; series: { name: string; values: number[] }[] };
export type WritingTest = { id: string; title: string; topic: string; task1: { prompt: string; chart: Chart }; task2: { prompt: string } };

export type SpeakingTest = {
  id: string; title: string; topic: string;
  part1: string[];
  part2: { cue: string; points: string[] };
  part3: string[];
};

export type Attempt = { module: Module; testId: string; title: string; band: number; detail: string; at: string };
