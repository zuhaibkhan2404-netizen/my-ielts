import Link from "next/link";
import { notFound } from "next/navigation";
import { listSets } from "@/lib/sets";

export const dynamicParams = false;
export const generateStaticParams = () => listSets().map(({ id }) => ({ id }));

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const set = listSets().find((s) => s.id === id);
  if (!set) notFound();
  return (
    <>
      <h1>Practice Set {set.number}</h1>
      <p className="muted">{set.tests.length === 4 ? "Full mock: take the four sections in order." : "Writing and speaking practice."} Your bands are saved under Progress.</p>
      <div className="grid">
        {set.tests.map((t, i) => (
          <Link key={t.module} href={`/${t.module}/${set.id}`} className="card tile">
            <p className="muted">Step {i + 1}</p>
            <h2 style={{ textTransform: "capitalize" }}>{t.module}</h2>
            <p className="muted">{t.topic}</p>
            <span>Start →</span>
          </Link>
        ))}
      </div>
    </>
  );
}
