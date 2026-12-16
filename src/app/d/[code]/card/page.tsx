import { notFound } from "next/navigation";
import Link from "next/link";
import { getDoctorByCode } from "@/lib/db";
import { siteOrigin } from "@/lib/origin";
import { displayName } from "@/lib/format";
import { QrSvg } from "@/components/qr";
import { Mark } from "@/components/chrome";
import { PrintButton } from "@/components/print-button";

export const metadata = { title: "QR card" };

export default async function CardPage({ params }: PageProps<"/d/[code]/card">) {
  const { code } = await params;
  const doctor = await getDoctorByCode(code);
  if (!doctor?.profile) notFound();
  const url = `${await siteOrigin()}/d/${doctor.code}`;
  const p = doctor.profile;

  return (
    <main className="container section">
      <div className="no-print" style={{ display: "flex", gap: "var(--space-md)", justifyContent: "center", marginBottom: "var(--space-xl)", flexWrap: "wrap" }}>
        <PrintButton />
        <Link className="link" href={`/d/${doctor.code}`} style={{ alignSelf: "center" }}>Back to the profile</Link>
      </div>
      <article className="qr-card">
        <span className="wordmark" style={{ justifySelf: "center" }}><Mark /> Know My Doctor</span>
        <h1>Scan to know your doctor</h1>
        <QrSvg value={url} label={`QR code linking to the profile of ${displayName(p)}`} />
        <div>
          <p className="who">{displayName(p)}</p>
          <p style={{ color: "var(--color-muted)" }}>{p.primarySpecialty}</p>
        </div>
        <p style={{ color: "var(--color-muted)", fontSize: "var(--text-sm)" }}>
          No camera? Visit {url.replace(/^https?:\/\//, "").replace(/\/d\/.*/, "")} and type the code{" "}
          <span className="mono" style={{ color: "var(--color-ink)", fontSize: "var(--text-lg)" }}>{doctor.code}</span>
        </p>
      </article>
    </main>
  );
}
