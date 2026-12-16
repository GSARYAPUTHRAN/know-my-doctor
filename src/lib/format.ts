import type { DoctorProfile } from "./types";

export function ageFrom(dob: string, now = new Date()) {
  if (!dob) return null;
  const d = new Date(dob);
  if (Number.isNaN(d.getTime())) return null;
  let age = now.getFullYear() - d.getFullYear();
  const m = now.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age--;
  return age;
}

export function yearsSince(year: string, now = new Date()) {
  const y = Number(year);
  if (!y) return null;
  return Math.max(0, now.getFullYear() - y);
}

export function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
}

export function displayName(p: Pick<DoctorProfile, "title" | "fullName">) {
  return [p.title, p.fullName].filter(Boolean).join(" ");
}

export function degreeLine(p: DoctorProfile) {
  return p.qualifications
    .map((q) => (q.specialty && q.degree !== "MBBS" ? `${q.degree} (${q.specialty})` : q.degree))
    .filter(Boolean)
    .join(", ");
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase())
    .join("");
}
