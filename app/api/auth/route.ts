import { z } from "zod";
import { HttpError, route } from "@/lib/api";
import { checkPassword, endSession, hashPassword, startSession } from "@/lib/auth";
import { allow, one, q } from "@/lib/db";

const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("logout") }),
  z.object({ action: z.literal("login"), email: z.string().max(200), password: z.string().max(200) }),
  z.object({ action: z.literal("register"), name: z.string().min(1).max(80), email: z.string().email().max(200), password: z.string().min(8).max(200), code: z.string().max(100).optional() }),
]);

export const POST = route(async (req) => {
  const parsed = Body.safeParse(await req.json());
  if (!parsed.success) throw new HttpError(400, "Enter a valid email and a password of at least 8 characters.");
  const body = parsed.data;
  if (body.action === "logout") return endSession();

  const email = body.email.trim().toLowerCase();
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!(await allow(`login:${email}`, 20, 1))) throw new HttpError(429, "Too many attempts. Try again in an hour.");

  if (body.action === "register") {
    if (email === adminEmail) throw new HttpError(400, "Use Sign in for the administrator account.");
    if (process.env.SIGNUP_CODE && body.code !== process.env.SIGNUP_CODE) throw new HttpError(403, "Wrong sign-up code.");
    const user = await one<{ id: number }>(
      "insert into users (email, name, password) values ($1,$2,$3) on conflict (email) do nothing returning id",
      [email, body.name.trim(), hashPassword(body.password)],
    );
    if (!user) throw new HttpError(409, "An account with this email already exists.");
    return startSession(user.id);
  }

  // The administrator account is defined by environment variables, so nobody can claim it by registering first.
  if (email === adminEmail && process.env.ADMIN_PASSWORD && body.password === process.env.ADMIN_PASSWORD) {
    await q(
      "insert into users (email, name, password, role) values ($1,'Administrator',$2,'admin') on conflict (email) do update set role = 'admin', password = excluded.password",
      [email, hashPassword(body.password)],
    );
  }
  const user = await one<{ id: number; password: string; role: string }>("select id, password, role from users where email = $1", [email]);
  if (!user || !checkPassword(body.password, user.password) || (user.role === "admin" && email !== adminEmail)) throw new HttpError(401, "Wrong email or password.");
  return startSession(user.id);
}, { open: true });
