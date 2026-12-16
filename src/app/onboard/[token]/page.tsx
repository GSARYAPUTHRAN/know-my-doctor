import Link from "next/link";
import { getDoctorByToken } from "@/lib/db";
import { emptyProfile } from "@/lib/types";
import { TopBar } from "@/components/chrome";
import { Wizard } from "./wizard";

export const metadata = { title: "Your profile", robots: { index: false } };

export default async function OnboardPage({ params }: PageProps<"/onboard/[token]">) {
  const { token } = await params;
  const doctor = await getDoctorByToken(token);

  if (!doctor) {
    return (
      <>
        <TopBar links={[]} />
        <main className="container section" style={{ display: "grid", gap: "var(--space-lg)" }}>
          <h1>This link is not valid</h1>
          <p className="lead" style={{ color: "var(--color-muted)" }}>
            It may have been copied only in part. Ask the person who sent it for a fresh link.
          </p>
          <Link className="link" href="/" style={{ justifySelf: "start" }}>Go to Know My Doctor</Link>
        </main>
      </>
    );
  }

  return (
    <>
      <TopBar links={[]} />
      <Wizard
        token={token}
        code={doctor.code}
        status={doctor.status}
        initial={doctor.profile ?? emptyProfile(doctor.invitedName)}
      />
    </>
  );
}
