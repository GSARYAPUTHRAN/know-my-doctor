import Link from "next/link";
import { notFound } from "next/navigation";
import { getDoctorByCode } from "@/lib/db";
import { ageFrom, degreeLine, displayName, formatDate, initials, yearsSince } from "@/lib/format";
import { NMC_REGISTER_URL } from "@/lib/constants";
import { TopBar, Footer } from "@/components/chrome";
import { Seal } from "@/components/seal";
import { ShareButton } from "@/components/share-button";

export async function generateMetadata({ params }: PageProps<"/d/[code]">) {
  const { code } = await params;
  const d = await getDoctorByCode(code);
  if (!d?.profile || d.status === "invited" || d.status === "rejected") return { title: "Doctor not found" };
  return {
    title: displayName(d.profile),
    description: `${d.profile.primarySpecialty}. ${degreeLine(d.profile)}. Registration ${d.profile.registration.number}, ${d.profile.registration.council}.`,
  };
}

export default async function ProfilePage({ params }: PageProps<"/d/[code]">) {
  const { code } = await params;
  const doctor = await getDoctorByCode(code);
  if (!doctor || !doctor.profile || doctor.status === "invited" || doctor.status === "rejected") notFound();

  const p = doctor.profile;
  const verified = doctor.status === "verified";
  const name = displayName(p);
  const exp = yearsSince(p.practisingSince);
  const age = ageFrom(p.dob);
  const quals = [...p.qualifications].sort((a, b) => Number(a.year) - Number(b.year));
  const practices = p.practices.filter((x) => x.hospital);
  let i = 0;
  const n = () => ({ "--i": i++ }) as React.CSSProperties;

  return (
    <>
      <TopBar />
      <main className="container">
        {!verified && (
          <p className="notice rise" style={{ marginTop: "var(--space-lg)" }}>
            These details were entered by the doctor and have not yet been checked against the medical council
            register. You can check the registration number yourself on the{" "}
            <a className="link" href={NMC_REGISTER_URL} target="_blank" rel="noreferrer">Indian Medical Register</a>.
          </p>
        )}

        <header className="profile-head">
          <div className="portrait">
            {p.photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={p.photo} alt={`Photograph of ${name}`} />
            ) : (
              <span className="portrait__initials" aria-hidden="true">{initials(p.fullName)}</span>
            )}
          </div>
          <div>
            <h1 className="rise" style={n()}>{name}</h1>
            <p className="specialty rise" style={n()}>{p.primarySpecialty}</p>
            <p className="degrees rise" style={n()}>{degreeLine(p)}</p>
          </div>
          <div className="seal-wrap">
            <Seal verified={verified} />
            {verified && doctor.verifiedAt ? (
              <p><strong>Registration verified</strong><br />Checked on {formatDate(doctor.verifiedAt)}</p>
            ) : (
              <p><strong>Verification pending</strong><br />Self-reported details</p>
            )}
          </div>
        </header>

        <div className="profile-body">
          <div>
            <section aria-labelledby="reg-h">
              <h2 id="reg-h" className="visually-hidden">Registration</h2>
              <dl className="register">
                <div className="register__row rise" style={n()}>
                  <dt>Registration number</dt>
                  <dd><span className="mono">{p.registration.number}</span><span className="sub">{p.registration.council}{p.registration.year ? `, registered ${p.registration.year}` : ""}</span></dd>
                </div>
                {p.additionalRegistrations.filter((r) => r.number).map((r) => (
                  <div className="register__row rise" style={n()} key={r.council + r.number}>
                    <dt>Also registered with</dt>
                    <dd><span className="mono">{r.number}</span><span className="sub">{r.council}{r.year ? `, ${r.year}` : ""}</span></dd>
                  </div>
                ))}
                {exp !== null && (
                  <div className="register__row rise" style={n()}>
                    <dt>Experience</dt>
                    <dd>{exp} {exp === 1 ? "year" : "years"}<span className="sub">Practising since {p.practisingSince}</span></dd>
                  </div>
                )}
                {(p.showDob && p.dob) || age !== null ? (
                  <div className="register__row rise" style={n()}>
                    <dt>{p.showDob ? "Date of birth" : "Age"}</dt>
                    <dd>{p.showDob && p.dob ? formatDate(p.dob) : `${age} years`}</dd>
                  </div>
                ) : null}
                {p.gender && (
                  <div className="register__row rise" style={n()}>
                    <dt>Gender</dt><dd>{p.gender}</dd>
                  </div>
                )}
                {p.languages.length > 0 && (
                  <div className="register__row rise" style={n()}>
                    <dt>Speaks</dt><dd>{p.languages.join(", ")}</dd>
                  </div>
                )}
              </dl>
            </section>

            {p.about && (
              <section>
                <h2>About</h2>
                <p className="lead" style={{ color: "var(--color-ink-2)" }}>{p.about}</p>
              </section>
            )}

            <section aria-labelledby="edu-h">
              <h2 id="edu-h">Education</h2>
              <ol className="timeline register" style={{ borderTop: "var(--rule-ink) solid var(--color-rule-ink)" }}>
                {quals.map((q, k) => (
                  <li key={k} className="rise" style={n()}>
                    <span className="year">{q.year || "n/a"}</span>
                    <div>
                      <div className="deg">{q.degree}{q.specialty ? `, ${q.specialty}` : ""}</div>
                      <div className="inst">{q.institution}</div>
                      {q.university && <div className="univ">{q.university}</div>}
                    </div>
                  </li>
                ))}
              </ol>
            </section>

            {practices.length > 0 && (
              <section aria-labelledby="prac-h">
                <h2 id="prac-h">Where to find them</h2>
                <dl className="register">
                  {practices.map((x, k) => (
                    <div className="register__row rise" style={n()} key={k}>
                      <dt>{x.role || "Consultant"}</dt>
                      <dd>
                        {x.hospital}
                        <span className="sub">{[x.address, x.city, x.state].filter(Boolean).join(", ")}</span>
                        {x.timings && <span className="sub">{x.timings}</span>}
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}

            {(p.memberships.length > 0 || p.awards.length > 0) && (
              <section>
                <h2>Memberships and honours</h2>
                <ul className="plain-list register">
                  {[...p.memberships, ...p.awards].map((m) => (
                    <li key={m} className="rise" style={n()}>{m}</li>
                  ))}
                </ul>
              </section>
            )}
          </div>

          <aside className="profile-aside">
            {p.consultationFee && (
              <div>
                <span className="label">Consultation fee</span>
                <p style={{ fontFamily: "var(--font-display)", fontSize: "var(--text-3xl)", lineHeight: 1.1 }}>
                  ₹{p.consultationFee}
                </p>
              </div>
            )}
            {p.clinicPhone && <a className="btn" href={`tel:${p.clinicPhone.replace(/\s/g, "")}`}>Call the clinic</a>}
            {p.publicEmail && <a className="link" href={`mailto:${p.publicEmail}`} style={{ justifySelf: "start" }}>{p.publicEmail}</a>}
            {p.website && <a className="link" href={p.website.startsWith("http") ? p.website : `https://${p.website}`} target="_blank" rel="noreferrer" style={{ justifySelf: "start" }}>Website</a>}
            <ShareButton title={name} />
            <div style={{ borderTop: "1px solid var(--color-rule)", paddingTop: "var(--space-md)", display: "grid", gap: "var(--space-xs)" }}>
              <span className="label">Profile code</span>
              <span className="mono" style={{ fontSize: "var(--text-xl)" }}>{doctor.code}</span>
              <a className="link" href={NMC_REGISTER_URL} target="_blank" rel="noreferrer" style={{ justifySelf: "start", fontSize: "var(--text-sm)" }}>
                Check the Indian Medical Register
              </a>
              <Link className="link" href={`/d/${doctor.code}/card`} style={{ justifySelf: "start", fontSize: "var(--text-sm)" }}>
                Print the QR card
              </Link>
            </div>
          </aside>
        </div>
      </main>
      <Footer />
    </>
  );
}
