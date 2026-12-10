import { z } from "zod";
import { createGuest, currentUser, User } from "./auth";

export class HttpError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

type Ctx = { params: Promise<Record<string, string>> };

/** Shared guard for API routes: same-origin writes, guest or admin identity, JSON errors. */
export function route(handler: (req: Request, user: User, params: Record<string, string>) => Promise<unknown>, { admin = false, open = false } = {}) {
  return async (req: Request, ctx: Ctx) => {
    try {
      const origin = req.headers.get("origin");
      if (req.method !== "GET" && origin && new URL(origin).host !== req.headers.get("host")) throw new HttpError(403, "Cross-site request blocked.");
      let user = await currentUser();
      if (admin && user.role !== "admin") throw new HttpError(403, "Administrators only.");
      if (!open && !user.id && req.method !== "GET") user = (await createGuest()) ?? user;
      const out = await handler(req, user, (await ctx?.params) ?? {});
      return out instanceof Response ? out : Response.json(out ?? { ok: true });
    } catch (e) {
      if (e instanceof HttpError) return Response.json({ error: e.message }, { status: e.status });
      if (e instanceof z.ZodError) return Response.json({ error: "Invalid or too long input." }, { status: 400 });
      console.error(e);
      return Response.json({ error: "Something went wrong. Please try again." }, { status: 500 });
    }
  };
}
