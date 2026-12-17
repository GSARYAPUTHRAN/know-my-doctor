import Link from "next/link";
import { TopBar, Footer } from "@/components/chrome";
import { Scanner } from "@/components/scanner";
import { ScanButton } from "@/components/scan-button";

const FIELDS = [
  ["Registration number", "The number your doctor holds with the National Medical Commission or a state medical council, with the year it was granted."],
  ["Degrees", "Every qualification, from MBBS onwards, with the college, the university and the year."],
  ["Specialty and experience", "What they practise and how many years they have been practising it."],
  ["Where they see patients", "Hospitals and clinics they practise at, with consultation timings."],
  ["Languages", "So you know you can be understood before you sit down."],
];

export default function Home() {
  return (
    <>
      <TopBar current="scan" />
      <main>
        <section className="container hero">
          <div className="hero__copy">
            <h1 className="rise">Know who is treating you</h1>
            <p className="lead rise" style={{ "--i": 1 } as React.CSSProperties}>
              Scan your doctor&apos;s code to see their Qualifications and Expertise.
            </p>
            <div className="hero__actions rise" style={{ "--i": 2 } as React.CSSProperties}>
              <ScanButton />
              <Link className="link" href="/find">Search by name</Link>
            </div>
          </div>
          <Scanner />
        </section>

        <section className="band">
          <div className="container">
            <div className="section-head">
              <h2>What the code shows you</h2>
              <p>One page per doctor, laid out like the register it is checked against.</p>
            </div>
            <dl className="register">
              {FIELDS.map(([k, v]) => (
                <div className="register__row" key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section className="section">
          <div className="container">
            <div className="section-head">
              <h2>How a profile is checked</h2>
            </div>
            <ol className="steps">
              <li>
                <h3>The doctor fills in their details</h3>
                <p>Each doctor receives a private link and enters their registration, degrees and practice.</p>
              </li>
              <li>
                <h3>We check the registration</h3>
                <p>Our team matches the number against the medical council register before the verified seal appears.</p>
              </li>
              <li>
                <h3>The code goes up at the clinic</h3>
                <p>A printed card with the doctor&apos;s QR code sits at the desk, on the door or on the prescription.</p>
              </li>
            </ol>
          </div>
        </section>

        <section className="band band--indigo">
          <div className="container">
            <h2>No code to hand?</h2>
            <p className="lead" style={{ marginTop: "var(--space-md)" }}>
              Search verified doctors by name, specialty, city or registration number.
            </p>
            <form action="/find" className="searchbar" role="search">
              <label className="visually-hidden" htmlFor="home-q">Search doctors</label>
              <input id="home-q" className="input" name="q" placeholder="Name, specialty, city or registration number" />
              <button className="btn" type="submit">Search</button>
            </form>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
