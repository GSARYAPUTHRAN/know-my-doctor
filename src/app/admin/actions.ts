"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createInvite, deleteDoctor, updateDoctor } from "@/lib/db";
import { endSession, isAdmin, passwordMatches, startSession } from "@/lib/auth";

async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin");
}

export async function login(_prev: { error?: string } | undefined, form: FormData) {
  const pw = String(form.get("password") ?? "");
  if (!passwordMatches(pw)) return { error: "That password is not right." };
  await startSession();
  redirect("/admin");
}

export async function logout() {
  await endSession();
  redirect("/admin");
}

export type InviteState = { error?: string; invite?: { name: string; contact: string; token: string; code: string } };

export async function invite(_prev: InviteState | undefined, form: FormData): Promise<InviteState> {
  await requireAdmin();
  const name = String(form.get("name") ?? "").trim();
  const contact = String(form.get("contact") ?? "").trim();
  if (name.length < 2) return { error: "Enter the doctor's name." };
  const d = await createInvite(name, contact);
  revalidatePath("/admin");
  return { invite: { name, contact, token: d.inviteToken, code: d.code } };
}

export async function setStatus(form: FormData) {
  await requireAdmin();
  const id = String(form.get("id"));
  const status = String(form.get("status"));
  const note = String(form.get("note") ?? "").trim();
  if (status !== "verified" && status !== "rejected" && status !== "submitted") return;
  await updateDoctor(id, (d) => {
    if (!d.profile) return;
    d.status = status;
    d.reviewNote = note || undefined;
    d.verifiedAt = status === "verified" ? new Date().toISOString() : undefined;
  });
  revalidatePath("/admin");
  revalidatePath(`/admin/doctors/${id}`);
}

export async function remove(form: FormData) {
  await requireAdmin();
  await deleteDoctor(String(form.get("id")));
  redirect("/admin");
}
