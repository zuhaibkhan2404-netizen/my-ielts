import { z } from "zod";
import { route } from "@/lib/api";
import { drill } from "@/lib/drill";
import { mark } from "@/lib/score";

export const POST = route(async (req) => {
  const { type, answers } = z.object({ type: z.enum(["tfng", "ynng", "mcq", "gap", "matching"]), answers: z.record(z.string(), z.string().max(200)) }).parse(await req.json());
  return { rows: mark(await drill(type), { q: answers }) };
});
