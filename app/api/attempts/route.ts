import { z } from "zod";
import { HttpError, route } from "@/lib/api";
import { one } from "@/lib/db";

/** Starts a test, or returns the one already in progress. */
export const POST = route(async (req, user) => {
  const { moduleId } = z.object({ moduleId: z.number().int() }).parse(await req.json());
  const m = await one(
    `select m.id, m.module, m.content, t.number, b.title from modules m join tests t on t.id = m.test_id join books b on b.id = t.book_id
     where m.id = $1 and ((m.published and t.published and b.published) or $2)`,
    [moduleId, user.role === "admin"],
  );
  if (!m) throw new HttpError(404, "This test is not available.");
  const created = await one(
    `insert into attempts (user_id, module_id, module, book_title, test_number, content) values ($1,$2,$3,$4,$5,$6)
     on conflict (user_id, module_id) where status = 'in_progress' do nothing returning id`,
    [user.id, m.id, m.module, m.title, m.number, JSON.stringify(m.content)],
  );
  return created ?? one("select id from attempts where user_id = $1 and module_id = $2 and status = 'in_progress'", [user.id, m.id]);
});
