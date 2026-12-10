import crypto from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { one, q, sha } from "./db";

export type User = { id: number; email: string; name: string; role: "student" | "admin" };
const COOKIE = "session";

export async function startSession(userId: number) {
  const token = crypto.randomBytes(32).toString("hex");
  await q("insert into sessions (token_hash, user_id, expires_at) values ($1, $2, now() + interval '30 days')", [sha(token), userId]);
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 30 * 86400 });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await q("delete from sessions where token_hash = $1", [sha(token)]);
  jar.delete(COOKIE);
}

/** The signed-in administrator, or this browser's guest. A guest who has not started anything has id 0. */
export async function currentUser(): Promise<User> {
  const token = (await cookies()).get(COOKIE)?.value;
  const user = token
    ? await one<User>("select u.id, u.email, u.name, u.role from sessions s join users u on u.id = s.user_id where s.token_hash = $1 and s.expires_at > now()", [sha(token)])
    : undefined;
  return user ?? { id: 0, email: "", name: "Guest", role: "student" };
}

/** Stores the guest the first time they save something, so page views alone create no rows. */
export async function createGuest(): Promise<User | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const hash = sha(token);
  const user = (await one<User>(
    "insert into users (email, name, password) values ($1,'Guest','') on conflict (email) do update set name = 'Guest' returning id, email, name, role",
    [`guest-${hash}`],
  ))!;
  await q(
    "insert into sessions (token_hash, user_id, expires_at) values ($1, $2, now() + interval '100 years') on conflict (token_hash) do update set user_id = excluded.user_id, expires_at = excluded.expires_at",
    [hash, user.id],
  );
  return user;
}

export async function requireAdmin() {
  const user = await currentUser();
  return user.role === "admin" ? user : redirect("/login");
}
