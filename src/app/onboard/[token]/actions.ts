"use server";

import { revalidatePath } from "next/cache";
import { getDoctorByToken, updateDoctor } from "@/lib/db";
import { sanitize, validateAll, type Errors } from "@/lib/validate";
import type { DoctorProfile } from "@/lib/types";

export type SubmitResult = { ok: true; code: string } | { ok: false; step?: number; errors?: Errors; message?: string };

export async function submitProfile(token: string, raw: DoctorProfile): Promise<SubmitResult> {
  const doctor = await getDoctorByToken(token);
  if (!doctor) return { ok: false, message: "This invite link is no longer valid. Ask for a new one." };

  const profile = sanitize(raw);
  const invalid = validateAll(profile);
  if (invalid) return { ok: false, ...invalid };

  await updateDoctor(doctor.id, (d) => {
    d.profile = profile;
    d.status = "submitted";
    d.verifiedAt = undefined;
    d.submittedAt = new Date().toISOString();
  });
  revalidatePath(`/d/${doctor.code}`);
  revalidatePath("/admin");
  return { ok: true, code: doctor.code };
}
