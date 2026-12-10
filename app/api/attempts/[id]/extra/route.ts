import { z } from "zod";
import { HttpError, route } from "@/lib/api";
import { reviewMistakes, sampleAnswer } from "@/lib/ai";
import { attemptFor } from "@/lib/data";
import { allow, q, setting } from "@/lib/db";

export const maxDuration = 300;

/** On-request extras: a review of objective mistakes, or an improved sample of a writing task. */
export const POST = route(async (req, user, { id }) => {
  const { kind, task = 1 } = z.object({ kind: z.enum(["review", "sample"]), task: z.number().int().min(1).max(2).optional() }).parse(await req.json());
  const a = await attemptFor(id, user, { write: true });
  const result = a.result;
  if (a.status !== "completed" || !result) throw new HttpError(409, "Submit the test first.");
  if (kind === "review" ? !result.rows : !result.tasks) throw new HttpError(400, "Not available for this module.");
  if (kind === "review" ? result.review : result.tasks![task - 1].sample) return; // already saved
  if (!(await allow(`ai:${user.id}`, await setting("dailyAiLimit", 10), 24))) throw new HttpError(429, "You have reached today's limit for AI feedback.");

  if (kind === "review") result.review = await reviewMistakes(a.content, result.rows!);
  else {
    const t = result.tasks![task - 1];
    t.sample = await sampleAnswer(task === 1 ? a.content.task1.prompt : a.content.task2.prompt, a.answers[`task${task}`], Math.min(9, t.band + 1.5));
  }
  await q("update attempts set result = $2 where id = $1", [a.id, JSON.stringify(result)]);
});
