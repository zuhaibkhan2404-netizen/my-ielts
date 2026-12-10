import { notFound } from "next/navigation";
import ObjectivePlayer from "@/components/ObjectivePlayer";
import { requireUser } from "@/lib/auth";
import { drill } from "@/lib/drill";
import { publicContent } from "@/lib/score";
import { QType, QTYPES } from "@/lib/types";

export default async function Page({ params }: { params: Promise<{ type: string }> }) {
  await requireUser();
  const type = (await params).type as QType;
  if (!(type in QTYPES)) notFound();
  const content = await drill(type);
  if (!content.sections!.length) return <p className="muted">No questions of this type yet.</p>;
  return <ObjectivePlayer content={publicContent(content)} module="reading" drillType={type} remaining={0} />;
}
