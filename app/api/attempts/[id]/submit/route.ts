import { z } from "zod";
import { HttpError, route } from "@/lib/api";
import { gradeSpeaking, gradeWriting, words } from "@/lib/ai";
import { AnswersSchema } from "@/lib/answers";
import { attemptFor } from "@/lib/data";
import { allow, one, q, setting } from "@/lib/db";
import { assessPronunciation } from "@/lib/pronunciation";
import { bandFor, DEFAULT_TABLES, mark, mean, roundBand } from "@/lib/score";
import type { Answers, Content, Result, Turn } from "@/lib/types";

export const maxDuration = 300;

export const POST = route(async (req, user, { id }) => {
  const body = z.object({ answers: AnswersSchema.optional() }).parse(await req.json());
  const a = await attemptFor(id, user, { write: true });
  const content = a.content as Content;

  // Claim the attempt in one statement so a double click cannot submit or bill twice.
  const claimed = await one<{ answers: Answers }>(
    `update attempts set status = 'evaluating', updated_at = now(), submitted_at = coalesce(submitted_at, now()),
       answers = case when status = 'in_progress' then coalesce($2::jsonb, answers) else answers end
     where id = $1 and (status in ('in_progress','failed') or (status = 'evaluating' and updated_at < now() - interval '6 minutes'))
     returning answers`,
    [a.id, body.answers ? JSON.stringify(body.answers) : null],
  );
  if (!claimed) throw new HttpError(409, "This test has already been submitted.");
  const answers = claimed.answers;

  const finish = (result: Result, band: number, raw: number | null = null, total: number | null = null) =>
    q("update attempts set status = 'completed', result = $2, band = $3, raw = $4, total = $5, updated_at = now() where id = $1", [a.id, JSON.stringify(result), band, raw, total]);

  try {
    if (a.module === "listening" || a.module === "reading") {
      const rows = mark(content, answers);
      const right = rows.filter((r) => r.status === "correct").length;
      const tables = await setting("bandTables", DEFAULT_TABLES);
      await finish({ rows }, bandFor(content.bandTable ?? tables[a.module], right, rows.length), right, rows.length);
      return;
    }

    if (a.module === "writing" ? words(answers.task1) < 20 || words(answers.task2) < 20 : !answers.turns?.some((t) => words(t.answer) >= 3))
      throw new HttpError(400, a.module === "writing" ? "Write at least 20 words for each task." : "Record or type at least one answer.");
    if (!(await allow(`ai:${user.id}`, await setting("dailyAiLimit", 10), 24))) throw new HttpError(429, "You have reached today's limit for AI marking.");

    if (a.module === "writing") {
      const tasks = await gradeWriting(content, [answers.task1!, answers.task2!]);
      await finish({ tasks }, roundBand((tasks[0].band + 2 * tasks[1].band) / 3));
    } else {
      const questions = [...content.part1!.map((q) => ({ part: 1, q })), { part: 2, q: content.part2!.cue }, ...content.part3!.map((q) => ({ part: 3, q }))];
      // Only recordings uploaded by this student may be read.
      const own = new Set((await q<{ id: string }>("select id from files where owner_id = $1", [user.id])).map((f) => f.id));
      const turns: Turn[] = answers.turns!.slice(0, questions.length).map((t) => ({ ...t, wav: t.wav && own.has(t.wav) ? t.wav : undefined }));
      const speaking = await gradeSpeaking(questions, turns, await assessPronunciation(turns));
      await finish({ speaking }, roundBand(mean(speaking.criteria.map((c) => c.band))));
    }
  } catch (e) {
    // Keep the answers and let the student retry. Invalid input goes back to editing.
    const status = e instanceof HttpError && e.status === 400 ? "in_progress" : "failed";
    await q(`update attempts set status = $2, submitted_at = case when $2 = 'in_progress' then null else submitted_at end, result = $3, updated_at = now() where id = $1`,
      [a.id, status, JSON.stringify({ error: e instanceof HttpError ? e.message : "Marking failed." })]);
    throw e;
  }
});
