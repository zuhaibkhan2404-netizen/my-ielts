import { notFound } from "next/navigation";
import { DRILLS, listTests } from "@/lib/content";
import { QType } from "@/lib/types";
import ObjectivePlayer from "@/components/ObjectivePlayer";

export const dynamicParams = false;
export const generateStaticParams = () => Object.keys(DRILLS).map((type) => ({ type }));

export default async function Page({ params }: { params: Promise<{ type: string }> }) {
  const type = (await params).type as QType;
  let n = 0;
  const sections = listTests("reading").flatMap((t) =>
    t.sections
      .map((s) => ({ ...s, groups: s.groups.filter((g) => g.type === type).map((g) => ({ ...g, questions: g.questions.map((q) => ({ ...q, n: ++n })) })) }))
      .filter((s) => s.groups.length),
  );
  if (!n) notFound();
  return <ObjectivePlayer drill module="reading" test={{ id: `drill-${type}`, title: `Drill: ${DRILLS[type]}`, topic: "Focused practice, about 1.5 minutes per question.", minutes: Math.ceil(n * 1.5), sections }} />;
}
