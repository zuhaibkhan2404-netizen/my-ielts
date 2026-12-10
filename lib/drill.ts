import { q } from "./db";
import { Content, QType, QTYPES } from "./types";

/** All published reading questions of one type, renumbered. */
export async function drill(type: QType): Promise<Content> {
  const rows = await q<{ content: Content }>(
    `select m.content from modules m join tests t on t.id = m.test_id join books b on b.id = t.book_id
     where m.module = 'reading' and m.published and t.published and b.published order by b.position, t.number`,
  );
  let n = 0;
  const sections = rows.flatMap(({ content }) =>
    (content.sections ?? [])
      .map((s) => ({ ...s, groups: s.groups.filter((g) => g.type === type && !g.table).map((g) => ({ ...g, questions: g.questions.map((x) => ({ ...x, n: ++n })) })) }))
      .filter((s) => s.groups.length),
  );
  return { title: `Drill: ${QTYPES[type]}`, topic: "Practice on one question type", sections };
}
