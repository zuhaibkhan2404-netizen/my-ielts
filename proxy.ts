import { NextRequest, NextResponse } from "next/server";

/** Gives every browser a private random id, so visitors can practise without signing in. */
export function proxy(req: NextRequest) {
  const existing = req.cookies.get("session")?.value;
  const token = existing ?? Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) => b.toString(16).padStart(2, "0")).join("");
  if (!existing) req.cookies.set("session", token);
  const res = NextResponse.next({ request: { headers: req.headers } });
  res.cookies.set("session", token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 400 * 86400 });
  return res;
}

export const config = { matcher: ["/((?!_next/|favicon.ico).*)"] };
