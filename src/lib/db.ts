import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { connection } from "next/server";
import type { Doctor } from "./types";

/*
 * A small JSON-file store. It keeps the MVP dependency-free; swap this module
 * for Postgres (or Supabase) before running more than one server instance.
 */
const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "doctors.json");

interface Store {
  doctors: Doctor[];
}

let queue: Promise<unknown> = Promise.resolve();

async function read(): Promise<Store> {
  try {
    return JSON.parse(await fs.readFile(DB_FILE, "utf8")) as Store;
  } catch {
    return { doctors: [] };
  }
}

async function write(store: Store) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmp = `${DB_FILE}.${process.pid}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(store, null, 2));
  await fs.rename(tmp, DB_FILE);
}

/** Serialise every read-modify-write so concurrent requests cannot clobber each other. */
function mutate<T>(fn: (store: Store) => T | Promise<T>): Promise<T> {
  const run = queue.then(async () => {
    const store = await read();
    const result = await fn(store);
    await write(store);
    return result;
  });
  queue = run.catch(() => undefined);
  return run;
}

const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
function makeCode(len = 6) {
  const bytes = randomBytes(len);
  return Array.from(bytes, (b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join("");
}

export async function listDoctors() {
  await connection();
  const { doctors } = await read();
  return [...doctors].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getDoctorById(id: string) {
  await connection();
  const { doctors } = await read();
  return doctors.find((d) => d.id === id) ?? null;
}

export async function getDoctorByCode(code: string) {
  await connection();
  const { doctors } = await read();
  const c = code.trim().toUpperCase();
  return doctors.find((d) => d.code === c) ?? null;
}

export async function getDoctorByToken(token: string) {
  await connection();
  const { doctors } = await read();
  return doctors.find((d) => d.inviteToken === token) ?? null;
}

export async function searchPublic(q: string) {
  await connection();
  const term = q.trim().toLowerCase();
  if (!term) return [];
  const { doctors } = await read();
  return doctors.filter((d) => {
    if (d.status !== "verified" || !d.profile) return false;
    const p = d.profile;
    const hay = [
      p.fullName,
      p.primarySpecialty,
      p.registration.number,
      d.code,
      ...p.practices.flatMap((x) => [x.hospital, x.city]),
    ]
      .join(" ")
      .toLowerCase();
    return hay.includes(term);
  });
}

export function createInvite(invitedName: string, invitedContact: string) {
  return mutate((store) => {
    let code = makeCode();
    while (store.doctors.some((d) => d.code === code)) code = makeCode();
    const doctor: Doctor = {
      id: randomBytes(8).toString("hex"),
      code,
      inviteToken: randomBytes(18).toString("base64url"),
      invitedName,
      invitedContact,
      status: "invited",
      createdAt: new Date().toISOString(),
    };
    store.doctors.push(doctor);
    return doctor;
  });
}

export function updateDoctor(id: string, patch: (d: Doctor) => void) {
  return mutate((store) => {
    const d = store.doctors.find((x) => x.id === id);
    if (!d) return null;
    patch(d);
    return d;
  });
}

export function deleteDoctor(id: string) {
  return mutate((store) => {
    store.doctors = store.doctors.filter((d) => d.id !== id);
  });
}
