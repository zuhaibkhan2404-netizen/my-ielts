import { z } from "zod";

const s = z.string().max(60000);
const opt = z.object({ key: z.string().max(10), text: s });
const question = z.object({ n: z.number().int(), text: s, answer: z.union([s, z.array(s)]).optional(), options: z.array(opt).optional(), explanation: s.optional() });
const group = z.object({ type: z.enum(["tfng", "ynng", "mcq", "gap", "matching"]), instructions: s, options: z.array(opt).optional(), image: s.optional(), table: z.array(z.array(s)).optional(), questions: z.array(question) });

export const ContentSchema = z.object({
  title: z.string().min(1).max(200),
  topic: z.string().max(300).default(""),
  minutes: z.number().min(1).max(240).optional(),
  playOnce: z.boolean().optional(),
  bandTable: z.array(z.tuple([z.number(), z.number()])).optional(),
  sections: z.array(z.object({ title: s, text: s.default(""), audio: s.optional(), image: s.optional(), groups: z.array(group) })).optional(),
  task1: z.object({ prompt: s, image: s.optional(), chart: z.object({ title: s, unit: s, labels: z.array(s), series: z.array(z.object({ name: s, values: z.array(z.number()) })) }).optional() }).optional(),
  task2: z.object({ prompt: s }).optional(),
  part1: z.array(s).optional(),
  part2: z.object({ cue: s, points: z.array(s) }).optional(),
  part3: z.array(s).optional(),
});
