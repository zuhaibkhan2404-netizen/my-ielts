import Library, { BookInfo } from "@/components/Library";
import { requireUser } from "@/lib/auth";
import { history, publishedModules } from "@/lib/data";

export default async function Page() {
  const user = await requireUser();
  const [modules, attempts] = await Promise.all([publishedModules(), history(user.id)]);
  const books: BookInfo[] = [];
  for (const m of modules) {
    let book = books.find((b) => b.id === m.book_id);
    if (!book) books.push((book = { id: m.book_id, title: m.book_title, tests: [] }));
    let test = book.tests.find((t) => t.number === m.number);
    if (!test) book.tests.push((test = { number: m.number, modules: [] }));
    const mine = attempts.filter((a) => a.module_id === m.id);
    test.modules.push({ id: m.id, module: m.module, topic: m.topic, status: mine.some((a) => a.status === "completed") ? "completed" : mine[0]?.status ?? "new" });
  }
  return <><h1>Test library</h1><Library books={books} /></>;
}
