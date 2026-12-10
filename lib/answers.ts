import { z } from "zod";

export const AnswersSchema = z.object({
  q: z.record(z.string(), z.string().max(200)).optional(),
  task1: z.string().max(8000).optional(),
  task2: z.string().max(12000).optional(),
  turns: z.array(z.object({ answer: z.string().max(6000), seconds: z.number().min(0).max(3600), file: z.string().max(40).optional(), wav: z.string().max(40).optional() })).max(30).optional(),
});
