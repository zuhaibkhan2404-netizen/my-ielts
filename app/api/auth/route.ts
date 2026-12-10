import crypto from "node:crypto";
import { z } from "zod";
import { HttpError, route } from "@/lib/api";
import { endSession, startSession } from "@/lib/auth";
import { allow, one, sha } from "@/lib/db";

const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("logout") }),
  z.object({ action: z.literal("login"), email: z.string().max(200), password: z.string().max(200) }),
]);

/** Administrator sign-in only. The account is defined by ADMIN_EMAIL and ADMIN_PASSWORD. */
export const POST = route(async (req) => {
  const body = Body.parse(await req.json());
  if (body.action === "logout") return endSession();

  const email = body.email.trim().toLowerCase();
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!(await allow("login:admin", 20, 1))) throw new HttpError(429, "Too many attempts. Try again in an hour.");
  const match = crypto.timingSafeEqual(Buffer.from(sha(body.password)), Buffer.from(sha(process.env.ADMIN_PASSWORD ?? "")));
  if (!adminEmail || !process.env.ADMIN_PASSWORD || email !== adminEmail || !match) throw new HttpError(401, "Wrong email or password.");
  const user = (await one<{ id: number }>(
    "insert into users (email, name, password, role) values ($1,'Administrator','','admin') on conflict (email) do update set role = 'admin' returning id",
    [email],
  ))!;
  return startSession(user.id);
}, { open: true });
