import { z } from "zod";
import { HttpError, route } from "@/lib/api";
import { AnswersSchema } from "@/lib/answers";
import { attemptFor } from "@/lib/data";
import { q } from "@/lib/db";

/** Auto-save while the test is in progress. */
export const PATCH = route(async (req, user, { id }) => {
  const { answers } = z.object({ answers: AnswersSchema }).parse(await req.json());
  const a = await attemptFor(id, user, { write: true });
  if (a.status !== "in_progress") throw new HttpError(409, "This test has already been submitted.");
  await q("update attempts set answers = $2, updated_at = now() where id = $1 and status = 'in_progress'", [a.id, JSON.stringify(answers)]);
});
