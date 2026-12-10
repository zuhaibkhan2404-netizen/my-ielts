import Link from "next/link";
import { AdminBook, Books, Settings } from "@/components/Admin";
import { requireAdmin } from "@/lib/auth";
import { history } from "@/lib/data";
import { q, setting } from "@/lib/db";
import { pronunciationEnabled } from "@/lib/pronunciation";
import { DEFAULT_TABLES } from "@/lib/score";

export default async function Page({ searchParams }: { searchParams: Promise<{ student?: string }> }) {
  await requireAdmin();
  const student = Number((await searchParams).student) || 0;
  const attempts = student ? await history(student) : [];
  const [books, tests, modules, students] = await Promise.all([
    q("select id, title, published from books order by position, id"),
    q("select id, book_id, number, published from tests order by number"),
    q("select id, test_id, module, published from modules"),
    q(`select u.id, u.name, u.email, count(a.id) filter (where a.status = 'completed')::int as done,
         avg(a.band) filter (where a.status = 'completed') as band, max(a.submitted_at) as last
       from users u left join attempts a on a.user_id = u.id where u.role = 'student' group by u.id order by last desc nulls last limit 200`),
  ]);
  const tree: AdminBook[] = books.map((b) => ({ ...b, tests: tests.filter((t) => t.book_id === b.id).map((t) => ({ ...t, modules: modules.filter((m) => m.test_id === t.id) })) }));
  return (
    <>
      <h1>Administrator</h1>
      <h2>Books and tests</h2>
      <Books books={tree} />
      <h2>Students</h2>
      <div className="card scroll">
        {!students.length ? <p className="muted">No students yet.</p> : (
          <table>
            <thead><tr><th>Name</th><th>Email</th><th>Completed</th><th>Average band</th><th></th></tr></thead>
            <tbody>{students.map((s) => <tr key={s.id}><td>{s.name}</td><td>{s.email}</td><td>{s.done}</td><td>{s.band == null ? "–" : Number(s.band).toFixed(1)}</td><td><a href={`/admin?student=${s.id}#student`}>View results</a></td></tr>)}</tbody>
          </table>
        )}
      </div>
      {student > 0 && (
        <div className="card" id="student">
          <h2>Results: {students.find((s) => s.id === student)?.name}</h2>
          {!attempts.length && <p className="muted">No attempts.</p>}
          {attempts.map((a) => <Link key={a.id} href={`/attempt/${a.id}`} className="row"><b>{a.module}</b><span className="muted">{a.book_title} · Test {a.test_number}</span><span>{a.status === "completed" ? `Band ${a.band}` : a.status} →</span></Link>)}
        </div>
      )}
      <Settings model={await setting("model", "")} dailyAiLimit={await setting("dailyAiLimit", 10)} tables={await setting("bandTables", DEFAULT_TABLES)}
        keys={{ claude: !!process.env.ANTHROPIC_API_KEY, azure: pronunciationEnabled() }} />
    </>
  );
}
