import crypto from "node:crypto";
import { z } from "zod";
import { HttpError, route } from "@/lib/api";
import { allow, one } from "@/lib/db";

const CONTENT = /^(audio\/(mpeg|mp4|wav|ogg|webm|x-m4a|aac)|image\/(png|jpeg|gif|webp)|application\/pdf)$/;

/** Registers an upload. Admins add test material; students add their own speaking recordings. */
export const POST = route(async (req, user) => {
  const body = z.object({ name: z.string().max(200), mime: z.string().max(100), purpose: z.enum(["content", "recording"]) }).parse(await req.json());
  const mime = body.mime.split(";")[0];
  if (body.purpose === "content") {
    if (user.role !== "admin") throw new HttpError(403, "Administrators only.");
    if (!CONTENT.test(mime)) throw new HttpError(400, "Upload audio, an image or a PDF.");
  } else {
    if (!/^audio\/(webm|mp4|ogg|wav)$/.test(mime)) throw new HttpError(400, "Not an audio recording.");
    if (!(await allow(`rec:${user.id}`, 150, 24) && await allow("rec:all", 600, 24))) throw new HttpError(429, "Daily recording limit reached.");
  }
  return one("insert into files (id, owner_id, name, mime) values ($1,$2,$3,$4) returning id", [crypto.randomUUID(), body.purpose === "content" ? null : user.id, body.name, mime]);
});
