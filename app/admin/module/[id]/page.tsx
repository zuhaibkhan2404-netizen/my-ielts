import Link from "next/link";
import { notFound } from "next/navigation";
import ModuleEditor from "@/components/ModuleEditor";
import { requireAdmin } from "@/lib/auth";
import { one } from "@/lib/db";
import { cap, Module, MODULES } from "@/lib/types";

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ module?: string }> }) {
  await requireAdmin();
  const testId = Number((await params).id) || 0;
  const module = (await searchParams).module as Module;
  const test = await one("select t.number, b.title from tests t join books b on b.id = t.book_id where t.id = $1", [testId]);
  if (!test || !MODULES.includes(module)) notFound();
  const m = await one("select id, content, published from modules where test_id = $1 and module = $2", [testId, module]);
  return (
    <>
      <p><Link href="/admin">← Admin</Link></p>
      <h1>{test.title} · Test {test.number} · {cap(module)}</h1>
      <ModuleEditor testId={testId} module={module} initial={m?.content ?? null} published={!!m?.published} moduleId={m?.id} />
    </>
  );
}
