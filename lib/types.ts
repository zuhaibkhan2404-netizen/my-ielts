export const MODULES = ["listening", "reading", "writing", "speaking"] as const;
export type Module = (typeof MODULES)[number];
export const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

export type QType = "tfng" | "ynng" | "mcq" | "gap" | "matching";
export const QTYPES: Record<QType, string> = {
  tfng: "True / False / Not Given",
  ynng: "Yes / No / Not Given",
  mcq: "Multiple choice",
  gap: "Completion and short answer",
  matching: "Matching and labelling",
};

export type Option = { key: string; text: string };
export type Question = { n: number; text: string; answer?: string | string[]; options?: Option[]; explanation?: string };
/** `table` cells may contain {7} to place the input for question 7. `image` is an uploaded file id (maps, diagrams). */
export type Group = { type: QType; instructions: string; options?: Option[]; image?: string; table?: string[][]; questions: Question[] };
export type Section = { title: string; text: string; audio?: string; image?: string; groups: Group[] };

export type Chart = { title: string; unit: string; labels: string[]; series: { name: string; values: number[] }[] };
export type BandTable = [number, number][];

/** One shape for all four modules; each uses the fields it needs. */
export type Content = {
  title: string;
  topic: string;
  minutes?: number;
  sections?: Section[];
  playOnce?: boolean;
  bandTable?: BandTable;
  task1?: { prompt: string; chart?: Chart; image?: string };
  task2?: { prompt: string };
  part1?: string[];
  part2?: { cue: string; points: string[] };
  part3?: string[];
};

export type Turn = { answer: string; seconds: number; file?: string; wav?: string };
export type Answers = { q?: Record<string, string>; task1?: string; task2?: string; turns?: Turn[] };

export type Row = { n: number; type: QType; part: number; text: string; given: string; correct: string; status: "correct" | "incorrect" | "unanswered"; explanation?: string; reference?: string };

export type Criterion = { name: string; band: number; explanation: string; strengths: string[]; weaknesses: string[]; examples: string[]; recommendations: string[] };
export type Fix = { category: string; original: string; corrected: string; explanation: string };
export type Vocab = { summary: string; suggestions: { word: string; better: string; why: string }[] };
export type TaskReport = {
  band: number; words: number; criteria: Criterion[]; grammar: Fix[]; vocabulary: Vocab; improvements: string[];
  structure: { introduction: string; body: string; support: string; conclusion: string; development: string };
  sample?: string;
};
export type SpeakingReport = {
  criteria: Criterion[]; grammar: Fix[]; vocabulary: Vocab; fluency: string; repetition: string;
  expressions: { instead: string; say: string }[]; strengths: string[]; weaknesses: string[]; improvements: string[]; sample: string;
  pronunciation: { status: "assessed" | "not_configured" | "unavailable"; score?: number; accuracy?: number; fluency?: number; words?: string[] };
};
export type Review = { summary: string; mistakes: { n: number; why: string; tip: string }[]; studyPlan: string[] };
export type Result = { rows?: Row[]; review?: Review; tasks?: TaskReport[]; speaking?: SpeakingReport; error?: string };
