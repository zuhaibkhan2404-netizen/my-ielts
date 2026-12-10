import { notFound } from "next/navigation";
import { getTest, listTests } from "@/lib/content";
import { MODULES, Module } from "@/lib/types";
import ObjectivePlayer from "@/components/ObjectivePlayer";
import WritingPlayer from "@/components/WritingPlayer";
import SpeakingPlayer from "@/components/SpeakingPlayer";

export const dynamicParams = false;
export const generateStaticParams = () => MODULES.flatMap((module) => listTests(module).map((t) => ({ module, id: t.id })));

export default async function Page({ params }: { params: Promise<{ module: string; id: string }> }) {
  const { module, id } = (await params) as { module: Module; id: string };
  if (module === "writing") { const t = getTest("writing", id); return t ? <WritingPlayer test={t} /> : notFound(); }
  if (module === "speaking") { const t = getTest("speaking", id); return t ? <SpeakingPlayer test={t} /> : notFound(); }
  const t = getTest(module, id);
  return t ? <ObjectivePlayer test={t} module={module} /> : notFound();
}
