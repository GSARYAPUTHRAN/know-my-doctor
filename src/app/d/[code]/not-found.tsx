import Link from "next/link";
import { TopBar, Footer } from "@/components/chrome";

export default function NotFound() {
  return (
    <>
      <TopBar />
      <main className="container section" style={{ display: "grid", gap: "var(--space-lg)" }}>
        <h1>No doctor with that code</h1>
        <p className="lead" style={{ color: "var(--color-muted)" }}>
          Check the six characters under the QR code, or search for the doctor by name.
        </p>
        <div className="hero__actions" style={{ marginTop: 0 }}>
          <Link className="btn" href="/#scan">Scan again</Link>
          <Link className="link" href="/find">Search by name</Link>
        </div>
      </main>
      <Footer />
    </>
  );
}
