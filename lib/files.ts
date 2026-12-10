import { q } from "./db";

export const CHUNK = 3 * 1024 * 1024; // below the request size limit of serverless hosts

export async function readFile(id: string): Promise<Buffer> {
  const rows = await q<{ data: Uint8Array }>("select data from file_chunks where file_id = $1 order by idx", [id]);
  return Buffer.concat(rows.map((r) => Buffer.from(r.data)));
}
