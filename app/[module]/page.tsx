import { notFound } from "next/navigation";
import { listTests } from "@/lib/content";
import { MODULES, Module } from "@/lib/types";
import TestList from "@/components/TestList";

export const dynamicParams = false;
export const generateStaticParams = () => MODULES.map((module) => ({ module }));

export default async function Page({ params }: { params: Promise<{ module: string }> }) {
  const module = (await params).module as Module;
  if (!MODULES.includes(module)) notFound();
  return (
    <>
      <h1>{module[0].toUpperCase() + module.slice(1)} tests</h1>
      <TestList module={module} tests={listTests(module).map(({ id, title, topic }) => ({ id, title, topic }))} />
    </>
  );
}
