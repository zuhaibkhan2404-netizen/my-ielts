import { z } from "zod";
import { HttpError, route } from "@/lib/api";
import { one, q } from "@/lib/db";
import { ContentSchema } from "@/lib/schema";
import { MODULES } from "@/lib/types";
import { isWarning, validate } from "@/scripts/validate.mjs";

const int = z.coerce.number().int();
const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("addBook"), title: z.string().trim().min(1).max(120), tests: int.min(1).max(12).default(4) }),
  z.object({ action: z.literal("publishBook"), id: int, published: z.boolean(), licensed: z.boolean().optional() }),
  z.object({ action: z.literal("deleteBook"), id: int }),
  z.object({ action: z.literal("addTest"), bookId: int }),
  z.object({ action: z.literal("publishTest"), id: int, published: z.boolean() }),
  z.object({ action: z.literal("deleteTest"), id: int }),
  z.object({ action: z.literal("saveModule"), testId: int, module: z.enum(MODULES), content: z.unknown(), publish: z.boolean(), licensed: z.boolean() }),
  z.object({ action: z.literal("deleteModule"), id: int }),
  z.object({
    action: z.literal("settings"), model: z.string().max(80), dailyAiLimit: int.min(0).max(1000), dailyAiTotal: int.min(0).max(100000),
    bandTables: z.object({ listening: z.array(z.tuple([z.number(), z.number()])).min(1), reading: z.array(z.tuple([z.number(), z.number()])).min(1) }),
  }),
]);

export const POST = route(async (req) => {
  const b = Body.parse(await req.json());
  switch (b.action) {
    case "addBook": {
      const book = await one("insert into books (slug, title, position) values (gen_random_uuid()::text, $1, (select coalesce(max(position),0)+1 from books)) returning id", [b.title]);
      for (let n = 1; n <= b.tests; n++) await q("insert into tests (book_id, number) values ($1,$2)", [book.id, n]);
      return;
    }
    case "publishBook": return void (await q("update books set published = $2 where id = $1", [b.id, b.published]));
    case "deleteBook": return void (await q("delete from books where id = $1", [b.id]));
    case "addTest": return void (await q("insert into tests (book_id, number) select $1, coalesce(max(number),0)+1 from tests where book_id = $1", [b.bookId]));
    case "publishTest": return void (await q("update tests set published = $2 where id = $1", [b.id, b.published]));
    case "deleteTest": return void (await q("delete from tests where id = $1", [b.id]));
    case "deleteModule": return void (await q("delete from modules where id = $1", [b.id]));
    case "saveModule": {
      const parsed = ContentSchema.safeParse(b.content);
      if (!parsed.success) throw new HttpError(400, `Invalid content at ${parsed.error.issues[0].path.join(".")}: ${parsed.error.issues[0].message}`);
      const problems: string[] = validate(b.module, parsed.data);
      const blocking = problems.filter((p) => !isWarning(p));
      if (b.publish && blocking.length) throw new HttpError(400, `Cannot publish: ${blocking.slice(0, 5).join("; ")}`);
      if (b.publish && !b.licensed) throw new HttpError(400, "Confirm that you own this content or are licensed to publish it.");
      const row = await one(
        `insert into modules (test_id, module, content, published) values ($1,$2,$3,$4)
         on conflict (test_id, module) do update set content = excluded.content, published = excluded.published returning id`,
        [b.testId, b.module, JSON.stringify(parsed.data), b.publish],
      );
      return { id: row.id, warnings: problems };
    }
    case "settings":
      for (const [key, value] of Object.entries({ model: b.model.trim(), dailyAiLimit: b.dailyAiLimit, dailyAiTotal: b.dailyAiTotal, bandTables: b.bandTables }))
        await q("insert into settings (key, value) values ($1,$2) on conflict (key) do update set value = excluded.value", [key, JSON.stringify(value)]);
  }
}, { admin: true });
