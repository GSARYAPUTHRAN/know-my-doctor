import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { connection } from "next/server";
import { neon } from "@neondatabase/serverless";
import type { Doctor } from "./types";

/*
 * Two interchangeable backends:
 * - Postgres (Neon) when DATABASE_URL is set: used on Vercel.
 * - A JSON file in ./data otherwise: zero-setup local development.
 */

interface Backend {
  all(): Promise<Doctor[]>;
  find(field: "id" | "code" | "inviteToken", value: string): Promise<Doctor | null>;
  insert(d: Doctor): Promise<void>;
  save(d: Doctor): Promise<void>;
  remove(id: string): Promise<void>;
}

/* ---------------- Postgres ---------------- */

function postgresBackend(url: string): Backend {
  const sql = neon(url);
  let ready: Promise<unknown> | null = null;
  const init = () =>
    (ready ??= sql`
      CREATE TABLE IF NOT EXISTS doctors (
        id           text PRIMARY KEY,
        code         text UNIQUE NOT NULL,
        invite_token text UNIQUE NOT NULL,
        status       text NOT NULL,
        created_at   timestamptz NOT NULL,
        doc          jsonb NOT NULL
      )`.catch((e) => {
      ready = null;
      throw e;
    }));

  const docs = (rows: Record<string, unknown>[]) => rows.map((r) => r.doc as Doctor);

  return {
    async all() {
      await init();
      return docs(await sql`SELECT doc FROM doctors ORDER BY created_at DESC`);
    },
    async find(field, value) {
      await init();
      const rows =
        field === "id"
          ? await sql`SELECT doc FROM doctors WHERE id = ${value}`
          : field === "code"
            ? await sql`SELECT doc FROM doctors WHERE code = ${value}`
            : await sql`SELECT doc FROM doctors WHERE invite_token = ${value}`;
      return docs(rows)[0] ?? null;
    },
    async insert(d) {
      await init();
      await sql`INSERT INTO doctors (id, code, invite_token, status, created_at, doc)
                VALUES (${d.id}, ${d.code}, ${d.inviteToken}, ${d.status}, ${d.createdAt}, ${JSON.stringify(d)}::jsonb)`;
    },
    async save(d) {
      await init();
      await sql`UPDATE doctors SET status = ${d.status}, doc = ${JSON.stringify(d)}::jsonb WHERE id = ${d.id}`;
    },
    async remove(id) {
      await init();
      await sql`DELETE FROM doctors WHERE id = ${id}`;
    },
  };
}

/* ---------------- JSON file ---------------- */

function fileBackend(): Backend {
  const DATA_DIR = path.join(process.cwd(), "data");
  const DB_FILE = path.join(DATA_DIR, "doctors.json");
  let queue: Promise<unknown> = Promise.resolve();

  async function read(): Promise<Doctor[]> {
    try {
      return (JSON.parse(await fs.readFile(DB_FILE, "utf8")) as { doctors: Doctor[] }).doctors;
    } catch {
      return [];
    }
  }

  /** Serialise read-modify-write so concurrent requests cannot clobber each other. */
  function mutate(fn: (doctors: Doctor[]) => Doctor[]) {
    const run = queue.then(async () => {
      const next = fn(await read());
      await fs.mkdir(DATA_DIR, { recursive: true });
      const tmp = `${DB_FILE}.${process.pid}.tmp`;
      await fs.writeFile(tmp, JSON.stringify({ doctors: next }, null, 2));
      await fs.rename(tmp, DB_FILE);
    });
    queue = run.catch(() => undefined);
    return run;
  }

  return {
    async all() {
      return (await read()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },
    async find(field, value) {
      return (await read()).find((d) => d[field] === value) ?? null;
    },
    insert: (d) => mutate((all) => [...all, d]),
    save: (d) => mutate((all) => all.map((x) => (x.id === d.id ? d : x))),
    remove: (id) => mutate((all) => all.filter((x) => x.id !== id)),
  };
}

const dbUrl = process.env.DATABASE_URL ?? process.env.POSTGRES_URL;
const store: Backend = dbUrl ? postgresBackend(dbUrl) : fileBackend();

/* ---------------- public API ---------------- */

const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
function makeCode(len = 6) {
  return Array.from(randomBytes(len), (b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join("");
}

export async function listDoctors() {
  await connection();
  return store.all();
}

export async function getDoctorById(id: string) {
  await connection();
  return store.find("id", id);
}

export async function getDoctorByCode(code: string) {
  await connection();
  return store.find("code", code.trim().toUpperCase());
}

export async function getDoctorByToken(token: string) {
  await connection();
  return store.find("inviteToken", token);
}

export async function searchPublic(q: string) {
  await connection();
  const term = q.trim().toLowerCase();
  if (!term) return [];
  return (await store.all()).filter((d) => {
    if (d.status !== "verified" || !d.profile) return false;
    const p = d.profile;
    return [p.fullName, p.primarySpecialty, p.registration.number, d.code, ...p.practices.flatMap((x) => [x.hospital, x.city])]
      .join(" ")
      .toLowerCase()
      .includes(term);
  });
}

export async function createInvite(invitedName: string, invitedContact: string) {
  for (let attempt = 0; ; attempt++) {
    const doctor: Doctor = {
      id: randomBytes(8).toString("hex"),
      code: makeCode(),
      inviteToken: randomBytes(18).toString("base64url"),
      invitedName,
      invitedContact,
      status: "invited",
      createdAt: new Date().toISOString(),
    };
    if (await store.find("code", doctor.code)) continue;
    try {
      await store.insert(doctor);
      return doctor;
    } catch (e) {
      if (attempt >= 3) throw e; // a unique-code race; retry with a fresh code
    }
  }
}

export async function updateDoctor(id: string, patch: (d: Doctor) => void) {
  const d = await store.find("id", id);
  if (!d) return null;
  patch(d);
  await store.save(d);
  return d;
}

export async function deleteDoctor(id: string) {
  await store.remove(id);
}
