import { z } from "zod";
import { currentUser, User } from "./auth";

export class HttpError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

type Ctx = { params: Promise<Record<string, string>> };

/** Shared guard for API routes: same-origin writes, signed-in user, JSON errors. */
export function route(handler: (req: Request, user: User, params: Record<string, string>) => Promise<unknown>, { admin = false, open = false } = {}) {
  return async (req: Request, ctx: Ctx) => {
    try {
      const origin = req.headers.get("origin");
      if (req.method !== "GET" && origin && new URL(origin).host !== req.headers.get("host")) throw new HttpError(403, "Cross-site request blocked.");
      const user = await currentUser();
      if (!open && !user) throw new HttpError(401, "Please sign in.");
      if (admin && user?.role !== "admin") throw new HttpError(403, "Administrators only.");
      const out = await handler(req, user as User, (await ctx?.params) ?? {});
      return out instanceof Response ? out : Response.json(out ?? { ok: true });
    } catch (e) {
      if (e instanceof HttpError) return Response.json({ error: e.message }, { status: e.status });
      if (e instanceof z.ZodError) return Response.json({ error: "Invalid or too long input." }, { status: 400 });
      console.error(e);
      return Response.json({ error: "Something went wrong. Please try again." }, { status: 500 });
    }
  };
}
