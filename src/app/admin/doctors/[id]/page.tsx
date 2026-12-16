import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { TopBar } from "@/components/chrome";
import { isAdmin } from "@/lib/auth";
import { getDoctorById } from "@/lib/db";
import { formatDate, initials } from "@/lib/format";
import { NMC_REGISTER_URL } from "@/lib/constants";
import { remove, setStatus } from "../../actions";
import { CopyInvite } from "../../copy-invite";

export const metadata = { title: "Check a doctor" };

function Row({ k, v, mono }: { k: string; v?: React.ReactNode; mono?: boolean }) {
  if (!v) return null;
  return (
    <div className="register__row">
      <dt>{k}</dt>
      <dd className={mono ? "mono" : undefined}>{v}</dd>
    </div>
  );
}

export default async function DoctorReview({ params }: PageProps<"/admin/doctors/[id]">) {
  if (!(await isAdmin())) redirect("/admin");
  const { id } = await params;
  const d = await getDoctorById(id);
  if (!d) notFound();
  const p = d.profile;

  return (
    <>
      <TopBar links={[{ href: "/admin", label: "All doctors", key: "admin" }]} />
      <main className="container" style={{ paddingBottom: "var(--space-3xl)" }}>
        <div className="admin-head">
          <div>
            <Link className="link" href="/admin" style={{ fontSize: "var(--text-sm)" }}>Back to the list</Link>
            <h1 style={{ marginTop: "var(--space-md)" }}>{p ? `${p.title} ${p.fullName}` : d.invitedName}</h1>
          </div>
          <span className={`status status--${d.status}`}>{d.status === "submitted" ? "To check" : d.status[0].toUpperCase() + d.status.slice(1)}</span>
        </div>

        {!p ? (
          <div className="empty">
            <h3>The doctor has not filled the form yet</h3>
            <p>Send the link again if they have lost it.</p>
            <CopyInvite token={d.inviteToken} />
          </div>
        ) : (
          <div className="profile-body">
            <div>
              <section>
                <h2>Registration to check</h2>
                <dl className="register">
                  <Row k="Registration number" v={p.registration.number} mono />
                  <Row k="Council" v={p.registration.council} />
                  <Row k="Year of registration" v={p.registration.year} mono />
                  {p.additionalRegistrations.map((r, i) => (
                    <Row key={i} k="Additional registration" v={`${r.number}, ${r.council}${r.year ? `, ${r.year}` : ""}`} />
                  ))}
                  <Row k="Date of birth" v={p.dob && `${formatDate(p.dob)} (${p.showDob ? "shown publicly" : "only age shown"})`} />
                  <Row k="Gender" v={p.gender} />
                </dl>
                <p className="notice notice--accent" style={{ marginTop: "var(--space-lg)" }}>
                  Search the{" "}
                  <a className="link" href={NMC_REGISTER_URL} target="_blank" rel="noreferrer">Indian Medical Register</a>{" "}
                  for the number and name above, and confirm the council, year and qualification match before verifying.
                </p>
              </section>

              <section>
                <h2>Qualifications</h2>
                <dl className="register">
                  {p.qualifications.map((q, i) => (
                    <Row key={i} k={`${q.degree}${q.specialty ? `, ${q.specialty}` : ""}`} v={<>{q.institution}<span className="sub">{[q.university, q.year].filter(Boolean).join(", ")}</span></>} />
                  ))}
                </dl>
              </section>

              <section>
                <h2>Practice</h2>
                <dl className="register">
                  <Row k="Primary specialty" v={p.primarySpecialty} />
                  <Row k="Practising since" v={p.practisingSince} mono />
                  {p.practices.map((x, i) => (
                    <Row key={i} k={x.role || "Practice"} v={<>{x.hospital}<span className="sub">{[x.address, x.city, x.state].filter(Boolean).join(", ")}</span><span className="sub">{x.timings}</span></>} />
                  ))}
                  <Row k="Consultation fee" v={p.consultationFee && `₹${p.consultationFee}`} />
                  <Row k="Languages" v={p.languages.join(", ")} />
                  <Row k="Memberships" v={p.memberships.join("; ")} />
                  <Row k="Awards" v={p.awards.join("; ")} />
                  <Row k="Clinic phone" v={p.clinicPhone} />
                  <Row k="Public email" v={p.publicEmail} />
                  <Row k="Website" v={p.website} />
                </dl>
              </section>
            </div>

            <aside className="profile-aside">
              <div className="portrait" style={{ maxWidth: 160 }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {p.photo ? <img src={p.photo} alt={`Photograph of ${p.fullName}`} /> : <span className="portrait__initials">{initials(p.fullName)}</span>}
              </div>
              <p className="hint">Submitted {d.submittedAt ? formatDate(d.submittedAt) : ""}{d.verifiedAt ? `, verified ${formatDate(d.verifiedAt)}` : ""}</p>

              <form action={setStatus} style={{ display: "grid", gap: "var(--space-sm)" }}>
                <input type="hidden" name="id" value={d.id} />
                <label className="field">
                  <span>Note <span className="hint">(kept with the record)</span></span>
                  <textarea className="textarea" name="note" defaultValue={d.reviewNote} style={{ minHeight: 80 }} placeholder="Checked on the register, entry matches." />
                </label>
                {d.status !== "verified" && <button className="btn" name="status" value="verified">Mark as verified</button>}
                {d.status !== "rejected" && <button className="btn btn--danger" name="status" value="rejected">Reject</button>}
                {d.status !== "submitted" && <button className="btn btn--quiet" name="status" value="submitted">Move back to checking</button>}
              </form>

              <div style={{ display: "grid", gap: "var(--space-sm)", borderTop: "1px solid var(--color-rule)", paddingTop: "var(--space-md)" }}>
                <Link className="link" href={`/d/${d.code}`} target="_blank" style={{ justifySelf: "start" }}>Open the public profile</Link>
                <Link className="link" href={`/d/${d.code}/card`} target="_blank" style={{ justifySelf: "start" }}>Print the QR card</Link>
                <CopyInvite token={d.inviteToken} />
              </div>

              <form action={remove}>
                <input type="hidden" name="id" value={d.id} />
                <ConfirmDelete />
              </form>
            </aside>
          </div>
        )}
      </main>
    </>
  );
}

function ConfirmDelete() {
  return (
    <details>
      <summary className="link" style={{ display: "inline", fontSize: "var(--text-sm)", color: "var(--color-error)" }}>Delete this doctor</summary>
      <p className="hint" style={{ marginBlock: "var(--space-sm)" }}>This removes the profile and its QR code for good.</p>
      <button className="btn btn--danger btn--small">Delete permanently</button>
    </details>
  );
}
