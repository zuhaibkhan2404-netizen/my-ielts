import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

type Query = (sql: string, params?: unknown[]) => Promise<any[]>;

const SCHEMA = `
create table if not exists users (id serial primary key, email text unique not null, name text not null, password text not null,
  role text not null default 'student', created_at timestamptz not null default now());
create table if not exists sessions (token_hash text primary key, user_id int not null references users on delete cascade, expires_at timestamptz not null);
create table if not exists books (id serial primary key, slug text unique not null, title text not null, position int not null default 0, published boolean not null default false);
create table if not exists tests (id serial primary key, book_id int not null references books on delete cascade, number int not null,
  published boolean not null default true, unique (book_id, number));
create table if not exists modules (id serial primary key, test_id int not null references tests on delete cascade,
  module text not null check (module in ('listening','reading','writing','speaking')), content jsonb not null,
  published boolean not null default false, unique (test_id, module));
create table if not exists files (id text primary key, owner_id int references users on delete cascade, name text not null, mime text not null,
  size int not null default 0, created_at timestamptz not null default now());
create table if not exists file_chunks (file_id text not null references files on delete cascade, idx int not null, data bytea not null, primary key (file_id, idx));
create table if not exists attempts (id serial primary key, user_id int not null references users on delete cascade,
  module_id int references modules on delete set null, module text not null, book_title text not null, test_number int not null,
  content jsonb not null, answers jsonb not null default '{}', status text not null default 'in_progress', result jsonb,
  raw int, total int, band real, started_at timestamptz not null default now(), submitted_at timestamptz, updated_at timestamptz not null default now());
create unique index if not exists one_open_attempt on attempts (user_id, module_id) where status = 'in_progress';
create table if not exists settings (key text primary key, value jsonb not null);
create table if not exists usage (id serial primary key, key text not null, at timestamptz not null default now());
create index if not exists usage_key on usage (key, at);
`;

/** Loads the original tests in content/ once, plus empty unpublished slots for licensed books. */
async function seed(q: Query) {
  if ((await q("select 1 from settings where key = 'seeded'")).length) return;
  const book = async (slug: string, title: string, position: number, published: boolean) => {
    await q("insert into books (slug, title, position, published) values ($1,$2,$3,$4) on conflict (slug) do nothing", [slug, title, position, published]);
    return (await q("select id from books where slug = $1", [slug]))[0].id as number;
  };
  const test = async (bookId: number, n: number) => {
    await q("insert into tests (book_id, number) values ($1,$2) on conflict do nothing", [bookId, n]);
    return (await q("select id from tests where book_id = $1 and number = $2", [bookId, n]))[0].id as number;
  };
  for (const module of ["listening", "reading", "writing", "speaking"]) {
    const dir = path.join(process.cwd(), "content", module);
    for (const file of fs.readdirSync(dir)) {
      const n = Number(file.match(/\d+/)?.[0]);
      if (!file.endsWith(".json") || !n) continue;
      const b = Math.ceil(n / 4);
      const testId = await test(await book(`my-ielts-${b}`, `My IELTS Book ${b}`, b, true), ((n - 1) % 4) + 1);
      const content = JSON.parse(fs.readFileSync(path.join(dir, file), "utf8"));
      await q("insert into modules (test_id, module, content, published) values ($1,$2,$3,true) on conflict do nothing", [testId, module, JSON.stringify(content)]);
    }
  }
  for (let n = 1; n <= 10; n++) {
    const id = await book(`cambridge-ielts-${n}`, `Cambridge IELTS ${n}`, 100 + n, false);
    for (let t = 1; t <= 4; t++) await test(id, t);
  }
  await q("insert into settings (key, value) values ('seeded', 'true') on conflict do nothing");
}

async function connect(): Promise<Query> {
  if (process.env.DATABASE_URL) {
    const { default: pg } = await import("pg");
    const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 5 });
    const q: Query = (sql, params) => pool.query(sql, params).then((r) => r.rows);
    // The lock stops two servers creating tables at the same time.
    const client = await pool.connect();
    try {
      await client.query("select pg_advisory_lock(727274)");
      await client.query(SCHEMA);
      await seed((sql, params) => client.query(sql, params).then((r) => r.rows));
    } finally {
      await client.query("select pg_advisory_unlock(727274)").catch(() => {});
      client.release();
    }
    return q;
  }
  if (process.env.VERCEL) throw new Error("DATABASE_URL is not set. Add a Postgres database in your Vercel project.");
  // Local development without a database server: an embedded Postgres stored in .data/
  const { PGlite } = await import("@electric-sql/pglite");
  fs.mkdirSync(".data", { recursive: true });
  const db = new PGlite(".data/db");
  await db.exec(SCHEMA);
  const q: Query = (sql, params) => db.query(sql, params as any[]).then((r) => r.rows as any[]);
  await seed(q);
  return q;
}

const globals = globalThis as unknown as { ieltsDb?: Promise<Query> };

export async function q<T = any>(sql: string, params?: unknown[]): Promise<T[]> {
  globals.ieltsDb ??= connect().catch((e) => { globals.ieltsDb = undefined; throw e; });
  return (await globals.ieltsDb)(sql, params) as Promise<T[]>;
}

export const one = async <T = any>(sql: string, params?: unknown[]) => (await q<T>(sql, params))[0] as T | undefined;
export const sha = (s: string) => crypto.createHash("sha256").update(s).digest("hex");

export async function setting<T>(key: string, fallback: T): Promise<T> {
  return (await one<{ value: T }>("select value from settings where key = $1", [key]))?.value ?? fallback;
}

/** Records one use of `key` and says whether it is still within `max` per `hours`. */
export async function allow(key: string, max: number, hours: number) {
  const row = await one<{ n: number }>("select count(*)::int as n from usage where key = $1 and at > now() - make_interval(hours => $2)", [key, hours]);
  if ((row?.n ?? 0) >= max) return false;
  await q("insert into usage (key) values ($1)", [key]);
  return true;
}

/** Per-visitor and whole-site daily caps on paid Claude calls. */
export async function allowAi(userId: number) {
  return (await allow(`ai:${userId}`, await setting("dailyAiLimit", 10), 24)) && allow("ai:all", await setting("dailyAiTotal", 50), 24);
}
