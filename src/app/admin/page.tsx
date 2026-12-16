import Link from "next/link";
import { TopBar } from "@/components/chrome";
import { isAdmin } from "@/lib/auth";
import { listDoctors } from "@/lib/db";
import { formatDate } from "@/lib/format";
import type { DoctorStatus } from "@/lib/types";
import { LoginForm } from "./login-form";
import { InviteForm } from "./invite-form";
import { logout } from "./actions";
import { CopyInvite } from "./copy-invite";

const TABS: { key: "all" | DoctorStatus; label: string }[] = [
  { key: "submitted", label: "To check" },
  { key: "verified", label: "Verified" },
  { key: "invited", label: "Invited, not filled" },
  { key: "rejected", label: "Rejected" },
  { key: "all", label: "All" },
];

const STATUS_LABEL: Record<DoctorStatus, string> = {
  invited: "Invited",
  submitted: "To check",
  verified: "Verified",
  rejected: "Rejected",
};

export const metadata = { title: "Team" };

export default async function AdminPage({ searchParams }: PageProps<"/admin">) {
  if (!(await isAdmin())) {
    return (
      <>
        <TopBar links={[]} />
        <main className="container"><LoginForm /></main>
      </>
    );
  }

  const sp = await searchParams;
  const tab = (TABS.find((t) => t.key === sp.status)?.key ?? "submitted") as (typeof TABS)[number]["key"];
  const doctors = await listDoctors();
  const counts = Object.fromEntries(TABS.map((t) => [t.key, t.key === "all" ? doctors.length : doctors.filter((d) => d.status === t.key).length]));
  const rows = tab === "all" ? doctors : doctors.filter((d) => d.status === tab);

  return (
    <>
      <TopBar
        links={[]}
        right={
          <form action={logout}>
            <button className="link" style={{ fontSize: "var(--text-sm)" }}>Sign out</button>
          </form>
        }
      />
      <main className="container" style={{ paddingBottom: "var(--space-3xl)" }}>
        <div className="admin-head">
          <h1>Doctors</h1>
        </div>
        <InviteForm />

        <nav className="tabs" aria-label="Filter by status">
          {TABS.map((t) => (
            <Link key={t.key} href={`/admin?status=${t.key}`} aria-current={tab === t.key ? "page" : undefined}>
              {t.label}<span className="count">{counts[t.key]}</span>
            </Link>
          ))}
        </nav>

        {rows.length === 0 ? (
          <div className="empty">
            <h3>{tab === "submitted" ? "Nothing waiting to be checked" : "No doctors here yet"}</h3>
            <p>{tab === "submitted" ? "Profiles appear here as soon as a doctor submits their form." : "Create an invite link above and send it to a doctor."}</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Doctor</th>
                  <th>Registration</th>
                  <th>Status</th>
                  <th>Updated</th>
                  <th><span className="visually-hidden">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((d) => (
                  <tr key={d.id}>
                    <td>
                      <div className="name">{d.profile ? `${d.profile.title} ${d.profile.fullName}` : d.invitedName}</div>
                      <div className="hint">{d.profile?.primarySpecialty || d.invitedContact || "No contact given"}</div>
                    </td>
                    <td>
                      {d.profile ? (
                        <>
                          <span className="mono">{d.profile.registration.number}</span>
                          <div className="hint">{d.profile.registration.council}</div>
                        </>
                      ) : (
                        <span className="hint">Not filled yet</span>
                      )}
                    </td>
                    <td><span className={`status status--${d.status}`}>{STATUS_LABEL[d.status]}</span></td>
                    <td className="hint">{formatDate(d.submittedAt ?? d.createdAt)}</td>
                    <td>
                      <div className="row-actions">
                        {d.status === "invited" ? (
                          <CopyInvite token={d.inviteToken} />
                        ) : (
                          <Link className="btn btn--small btn--quiet" href={`/admin/doctors/${d.id}`}>
                            {d.status === "submitted" ? "Check" : "Open"}
                          </Link>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </>
  );
}
