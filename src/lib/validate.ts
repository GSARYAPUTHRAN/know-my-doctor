import type { DoctorProfile } from "./types";

export type Errors = Record<string, string>;

const SPECIALIST_DEGREES = ["MD", "MS", "DNB", "DM", "MCh", "DrNB"];
const YEAR_RE = /^\d{4}$/;

function yearOk(y: string, min = 1940) {
  const n = Number(y);
  return YEAR_RE.test(y) && n >= min && n <= new Date().getFullYear();
}

export const STEP_TITLES = ["About you", "Registration", "Degrees", "Practice", "Review"] as const;

export function validateStep(step: number, p: DoctorProfile): Errors {
  const e: Errors = {};
  if (step === 0) {
    if (p.fullName.trim().length < 3) e.fullName = "Enter your full name as it appears on your registration.";
    if (!p.dob) e.dob = "Enter your date of birth.";
    else {
      const age = (Date.now() - new Date(p.dob).getTime()) / 31_557_600_000;
      if (!(age >= 21 && age <= 100)) e.dob = "Check the date of birth.";
    }
    if (p.about.length > 600) e.about = "Keep this under 600 characters.";
  }
  if (step === 1) {
    if (!p.registration.council) e["registration.council"] = "Choose the council you are registered with.";
    if (!/^[A-Za-z0-9/\-. ]{2,24}$/.test(p.registration.number.trim()))
      e["registration.number"] = "Enter the registration number exactly as on your certificate.";
    if (!yearOk(p.registration.year)) e["registration.year"] = "Enter the four-digit year of registration.";
    if (!yearOk(p.practisingSince)) e.practisingSince = "Enter the year you started practising.";
    p.additionalRegistrations.forEach((r, i) => {
      if (!r.council) e[`addreg.${i}.council`] = "Choose a council, or remove this row.";
      if (!r.number.trim()) e[`addreg.${i}.number`] = "Enter the number, or remove this row.";
    });
  }
  if (step === 2) {
    if (p.qualifications.length === 0) e.qualifications = "Add at least one degree.";
    p.qualifications.forEach((q, i) => {
      if (!q.degree) e[`qual.${i}.degree`] = "Choose the degree.";
      if (SPECIALIST_DEGREES.includes(q.degree) && !q.specialty.trim())
        e[`qual.${i}.specialty`] = "Name the specialty for this degree.";
      if (!q.institution.trim()) e[`qual.${i}.institution`] = "Enter the college or institute.";
      if (!yearOk(q.year)) e[`qual.${i}.year`] = "Enter the year you passed.";
    });
    if (!p.primarySpecialty.trim()) e.primarySpecialty = "Choose what you mainly practise.";
  }
  if (step === 3) {
    const filled = p.practices.filter((x) => x.hospital.trim());
    if (filled.length === 0) e["prac.0.hospital"] = "Add at least one hospital or clinic.";
    p.practices.forEach((x, i) => {
      if (x.hospital.trim() && !x.city.trim()) e[`prac.${i}.city`] = "Enter the city.";
      if (x.hospital.trim() && !x.state) e[`prac.${i}.state`] = "Choose the state.";
    });
    if (p.consultationFee && !/^\d{1,6}$/.test(p.consultationFee)) e.consultationFee = "Enter the fee in rupees, numbers only.";
    if (p.publicEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.publicEmail)) e.publicEmail = "Check the email address.";
    if (p.clinicPhone && !/^[+\d][\d\s-]{7,16}$/.test(p.clinicPhone)) e.clinicPhone = "Check the phone number.";
  }
  if (step === 4) {
    if (!p.declaration) e.declaration = "Please confirm the declaration to submit.";
  }
  return e;
}

export function validateAll(p: DoctorProfile) {
  for (let s = 0; s < STEP_TITLES.length; s++) {
    const e = validateStep(s, p);
    if (Object.keys(e).length) return { step: s, errors: e };
  }
  return null;
}

/** Trim strings and cap lengths so a hand-crafted request cannot store anything odd. */
export function sanitize(input: DoctorProfile): DoctorProfile {
  const s = (v: unknown, max = 200) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  const list = (v: unknown, max = 20) => (Array.isArray(v) ? v.map((x) => s(x, 160)).filter(Boolean).slice(0, max) : []);
  const reg = (r: Partial<DoctorProfile["registration"]> = {}) => ({ council: s(r.council, 120), number: s(r.number, 24), year: s(r.year, 4) });
  const photo = typeof input.photo === "string" && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(input.photo) && input.photo.length < 400_000 ? input.photo : "";
  return {
    title: s(input.title, 12) || "Dr.",
    fullName: s(input.fullName, 120),
    gender: s(input.gender, 40),
    dob: s(input.dob, 10),
    showDob: !!input.showDob,
    photo,
    about: s(input.about, 600),
    languages: list(input.languages, 16),
    primarySpecialty: s(input.primarySpecialty, 120),
    practisingSince: s(input.practisingSince, 4),
    registration: reg(input.registration),
    additionalRegistrations: (input.additionalRegistrations ?? []).slice(0, 5).map(reg),
    qualifications: (input.qualifications ?? []).slice(0, 12).map((q) => ({
      degree: s(q.degree, 80), specialty: s(q.specialty, 120), institution: s(q.institution, 160), university: s(q.university, 160), year: s(q.year, 4),
    })),
    practices: (input.practices ?? []).slice(0, 6).map((x) => ({
      hospital: s(x.hospital, 160), role: s(x.role, 80), city: s(x.city, 80), state: s(x.state, 60), address: s(x.address, 240), timings: s(x.timings, 160),
    })),
    consultationFee: s(input.consultationFee, 6),
    memberships: list(input.memberships),
    awards: list(input.awards),
    clinicPhone: s(input.clinicPhone, 20),
    publicEmail: s(input.publicEmail, 120),
    website: s(input.website, 160),
    declaration: !!input.declaration,
  };
}
