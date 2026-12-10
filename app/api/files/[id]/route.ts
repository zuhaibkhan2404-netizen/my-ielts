import { HttpError, route } from "@/lib/api";
import { one, q } from "@/lib/db";
import { CHUNK, readFile } from "@/lib/files";

type F = { id: string; owner_id: number | null; mime: string; size: number };

export const PUT = route(async (req, user, { id }) => {
  const f = await one<F>("select * from files where id = $1", [id]);
  if (!f || (f.owner_id === null ? user.role !== "admin" : f.owner_id !== user.id)) throw new HttpError(404, "File not found.");
  const idx = Number(new URL(req.url).searchParams.get("idx") ?? 0);
  const data = Buffer.from(await req.arrayBuffer());
  const maxChunks = f.owner_id === null ? 40 : 3;
  if (!data.length || data.length > CHUNK || !Number.isInteger(idx) || idx < 0 || idx >= maxChunks) throw new HttpError(413, "File is too large.");
  await q("insert into file_chunks (file_id, idx, data) values ($1,$2,$3) on conflict (file_id, idx) do update set data = excluded.data", [id, idx, data]);
  await q("update files set size = (select coalesce(sum(length(data)),0) from file_chunks where file_id = $1) where id = $1", [id]);
});

export const GET = route(async (req, user, { id }) => {
  const f = await one<F>("select * from files where id = $1", [id]);
  // Test material is for signed-in users; recordings only for their owner and administrators.
  if (!f || (f.owner_id !== null && f.owner_id !== user.id && user.role !== "admin")) throw new HttpError(404, "File not found.");
  const all = new Uint8Array(await readFile(id));
  const headers: Record<string, string> = { "content-type": f.mime, "accept-ranges": "bytes", "cache-control": "private, max-age=3600", "x-content-type-options": "nosniff" };
  const range = req.headers.get("range")?.match(/bytes=(\d*)-(\d*)/);
  if (range && all.length) {
    const start = range[1] ? Number(range[1]) : Math.max(0, all.length - Number(range[2]));
    // Responses stay under the host's size limit; players request the next range themselves.
    const end = Math.min(range[1] && range[2] ? Number(range[2]) : all.length - 1, start + CHUNK - 1, all.length - 1);
    if (start > end) return new Response(null, { status: 416, headers: { "content-range": `bytes */${all.length}` } });
    return new Response(all.slice(start, end + 1), { status: 206, headers: { ...headers, "content-range": `bytes ${start}-${end}/${all.length}` } });
  }
  return new Response(all, { headers });
});
