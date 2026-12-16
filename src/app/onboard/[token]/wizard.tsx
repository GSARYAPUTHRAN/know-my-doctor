"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import type { DoctorProfile, DoctorStatus, Practice, Qualification, Registration } from "@/lib/types";
import { COUNCILS, DEGREES, LANGUAGES, SPECIALTIES, STATES } from "@/lib/constants";
import { STEP_TITLES, validateStep, type Errors } from "@/lib/validate";
import { degreeLine, displayName, formatDate, initials } from "@/lib/format";
import { Seal } from "@/components/seal";
import { submitProfile } from "./actions";

const STEP_LEADS = [
  "How you will appear to patients. Your date of birth is used to show your age; you choose whether the full date is shown.",
  "Your medical council registration. This is what we check before your profile shows the verified seal.",
  "Every qualification from MBBS onwards, with where and when you earned it.",
  "Where patients can find you, and how to reach the clinic.",
  "Read it through once as a patient would see it, then submit.",
];

/* ---------------- small field helpers ---------------- */

function Text({
  label, value, onChange, error, hint, id, ...rest
}: {
  label: string; value: string; onChange: (v: string) => void; error?: string; hint?: string; id: string;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "id">) {
  return (
    <label className="field" htmlFor={id}>
      <span>{label}</span>
      <input
        id={id} className="input" value={value} onChange={(e) => onChange(e.target.value)}
        aria-invalid={!!error} aria-describedby={error ? `${id}-err` : hint ? `${id}-hint` : undefined} {...rest}
      />
      {hint && !error && <span id={`${id}-hint`} className="hint">{hint}</span>}
      {error && <span id={`${id}-err`} className="error-text">{error}</span>}
    </label>
  );
}

function Select({
  label, value, onChange, options, error, id, placeholder = "Choose…",
}: {
  label: string; value: string; onChange: (v: string) => void; options: string[]; error?: string; id: string; placeholder?: string;
}) {
  return (
    <label className="field" htmlFor={id}>
      <span>{label}</span>
      <select id={id} className="select" value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={!!error} aria-describedby={error ? `${id}-err` : undefined}>
        <option value="">{placeholder}</option>
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
      {error && <span id={`${id}-err`} className="error-text">{error}</span>}
    </label>
  );
}

function TagInput({ label, values, onChange, placeholder, id }: { label: string; values: string[]; onChange: (v: string[]) => void; placeholder: string; id: string }) {
  const [draft, setDraft] = useState("");
  function add() {
    const v = draft.trim();
    if (v && !values.includes(v)) onChange([...values, v]);
    setDraft("");
  }
  return (
    <div className="field">
      <label htmlFor={id} className="label">{label}</label>
      <div style={{ display: "flex", gap: "var(--space-sm)" }}>
        <input id={id} className="input" value={draft} placeholder={placeholder}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }} />
        <button type="button" className="btn btn--quiet" onClick={add}>Add</button>
      </div>
      {values.length > 0 && (
        <div className="chips">
          {values.map((v) => (
            <button type="button" key={v} className="chip" aria-pressed="true" onClick={() => onChange(values.filter((x) => x !== v))} aria-label={`Remove ${v}`}>
              {v} <span aria-hidden="true">×</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

async function resizePhoto(file: File): Promise<string> {
  const bmp = await createImageBitmap(file);
  const max = 560;
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * scale);
  c.height = Math.round(bmp.height * scale);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.82);
}

/* ---------------- the wizard ---------------- */

export function Wizard({ token, status, initial }: { token: string; code?: string; status: DoctorStatus; initial: DoctorProfile }) {
  const draftKey = `kmd-draft-${token}`;
  const [p, setP] = useState<DoctorProfile>(initial);
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [reached, setReached] = useState(0);
  const [errors, setErrors] = useState<Errors>({});
  const [serverMsg, setServerMsg] = useState("");
  const [savedAt, setSavedAt] = useState<string>("");
  const [done, setDone] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const panelRef = useRef<HTMLDivElement>(null);
  const hydrated = useRef(false);

  // Restore a draft saved on this device.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(draftKey);
      if (raw) {
        const saved = JSON.parse(raw) as { p: DoctorProfile; step: number; reached: number };
        /* eslint-disable react-hooks/set-state-in-effect */
        setP({ ...initial, ...saved.p });
        setStep(saved.step ?? 0);
        setReached(saved.reached ?? 0);
        setSavedAt("Draft restored from this device");
        /* eslint-enable react-hooks/set-state-in-effect */
      }
    } catch {}
    hydrated.current = true;
  }, [draftKey, initial]);

  // Autosave.
  useEffect(() => {
    if (!hydrated.current || done) return;
    const t = setTimeout(() => {
      try {
        localStorage.setItem(draftKey, JSON.stringify({ p, step, reached }));
        setSavedAt("Saved on this device");
      } catch {
        setSavedAt("Could not save a draft (photo may be too large)");
      }
    }, 500);
    return () => clearTimeout(t);
  }, [p, step, reached, draftKey, done]);

  const up = (patch: Partial<DoctorProfile>) => setP((x) => ({ ...x, ...patch }));
  const upReg = (patch: Partial<Registration>) => setP((x) => ({ ...x, registration: { ...x.registration, ...patch } }));
  const upList = <K extends "qualifications" | "practices" | "additionalRegistrations">(key: K, i: number, patch: Partial<DoctorProfile[K][number]>) =>
    setP((x) => ({ ...x, [key]: (x[key] as object[]).map((row, j) => (j === i ? { ...row, ...patch } : row)) }));
  const addRow = <K extends "qualifications" | "practices" | "additionalRegistrations">(key: K, row: DoctorProfile[K][number]) =>
    setP((x) => ({ ...x, [key]: [...(x[key] as object[]), row] }));
  const delRow = (key: "qualifications" | "practices" | "additionalRegistrations", i: number) =>
    setP((x) => ({ ...x, [key]: (x[key] as object[]).filter((_, j) => j !== i) }));

  function focusFirstError() {
    requestAnimationFrame(() => panelRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
  }

  function goTo(next: number) {
    if (next > step) {
      for (let s = step; s < next; s++) {
        const e = validateStep(s, p);
        if (Object.keys(e).length) {
          if (s !== step) { setDir(1); setStep(s); }
          setErrors(e);
          focusFirstError();
          return;
        }
      }
    }
    setErrors({});
    setDir(next > step ? 1 : -1);
    setStep(next);
    setReached((r) => Math.max(r, next));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function submit() {
    const e = validateStep(4, p);
    if (Object.keys(e).length) { setErrors(e); focusFirstError(); return; }
    setServerMsg("");
    startTransition(async () => {
      const res = await submitProfile(token, p);
      if (res.ok) {
        localStorage.removeItem(draftKey);
        setDone(res.code);
        window.scrollTo({ top: 0 });
      } else if (res.errors && res.step !== undefined) {
        setDir(-1); setStep(res.step); setErrors(res.errors); focusFirstError();
      } else {
        setServerMsg(res.message ?? "Something went wrong. Your draft is safe; try again.");
      }
    });
  }

  if (done) return <Success code={done} profile={p} />;

  const err = (k: string) => errors[k];

  return (
    <>
      <div className="progress" aria-hidden="true"><i style={{ transform: `scaleX(${(step + 1) / STEP_TITLES.length})` }} /></div>
      <main className="container wizard">
        <nav className="wizard__rail" aria-label="Form steps">
          <p className="hint" style={{ marginBottom: "var(--space-sm)" }}>
            {status === "verified" ? "Editing a verified profile. Changes go back for a quick check." : `Step ${step + 1} of ${STEP_TITLES.length}`}
          </p>
          <ol>
            {STEP_TITLES.map((t, i) => (
              <li key={t}>
                <button type="button" onClick={() => goTo(i)} disabled={i > reached && i > step + 1}
                  aria-current={i === step ? "step" : undefined} data-done={i < step || i <= reached}>
                  <span className="n">{String(i + 1).padStart(2, "0")}</span>{t}
                </button>
              </li>
            ))}
          </ol>
        </nav>

        <div className="wizard__panel" ref={panelRef}>
          <div key={step} className="step-panel" style={{ "--dir": dir } as React.CSSProperties}>
              <header>
                <h2>{STEP_TITLES[step]}</h2>
                <p>{STEP_LEADS[step]}</p>
              </header>

              <form className="wizard__fields" onSubmit={(e) => { e.preventDefault(); if (step < 4) goTo(step + 1); else submit(); }} noValidate>
                {step === 0 && (
                  <>
                    <div className="photo-drop">
                      <div className="portrait">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {p.photo ? <img src={p.photo} alt="Your photograph" /> : <span className="portrait__initials" style={{ fontSize: "var(--text-2xl)" }}>{initials(p.fullName) || "Dr"}</span>}
                      </div>
                      <div className="field">
                        <span className="label">Photograph</span>
                        <span className="hint">A clear, recent photo of your face. Patients use it to recognise you.</span>
                        <div style={{ display: "flex", gap: "var(--space-sm)", flexWrap: "wrap" }}>
                          <label className="btn btn--quiet btn--small" style={{ cursor: "pointer" }}>
                            {p.photo ? "Change photo" : "Upload photo"}
                            <input type="file" accept="image/*" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (f) up({ photo: await resizePhoto(f) }); }} />
                          </label>
                          {p.photo && <button type="button" className="link" onClick={() => up({ photo: "" })}>Remove</button>}
                        </div>
                      </div>
                    </div>
                    <div className="grid-3" style={{ gridTemplateColumns: "minmax(0, 7rem) minmax(0, 1fr)" }}>
                      <Select id="title" label="Title" value={p.title} onChange={(v) => up({ title: v })} options={["Dr.", "Prof. Dr.", "Lt. Col. Dr.", "Col. Dr."]} placeholder="None" />
                      <Text id="fullName" label="Full name" value={p.fullName} onChange={(v) => up({ fullName: v })} error={err("fullName")} autoComplete="name" hint="As printed on your registration certificate." />
                    </div>
                    <div className="grid-2">
                      <Select id="gender" label="Gender" value={p.gender} onChange={(v) => up({ gender: v })} options={["Female", "Male", "Non-binary", "Prefer not to say"]} />
                      <Text id="dob" type="date" label="Date of birth" value={p.dob} onChange={(v) => up({ dob: v })} error={err("dob")} max={new Date().toISOString().slice(0, 10)} />
                    </div>
                    <fieldset className="field" style={{ border: 0, padding: 0, margin: 0 }}>
                      <legend className="label" style={{ marginBottom: "var(--space-xs)" }}>On your public profile, show</legend>
                      <div className="chips" role="radiogroup">
                        <button type="button" className="chip" role="radio" aria-checked={!p.showDob} onClick={() => up({ showDob: false })}>Only my age</button>
                        <button type="button" className="chip" role="radio" aria-checked={p.showDob} onClick={() => up({ showDob: true })}>My full date of birth</button>
                      </div>
                    </fieldset>
                    <div className="field">
                      <span className="label">Languages you consult in</span>
                      <div className="chips">
                        {LANGUAGES.map((l) => {
                          const on = p.languages.includes(l);
                          return (
                            <button type="button" key={l} className="chip" aria-pressed={on}
                              onClick={() => up({ languages: on ? p.languages.filter((x) => x !== l) : [...p.languages, l] })}>{l}</button>
                          );
                        })}
                      </div>
                    </div>
                    <label className="field" htmlFor="about">
                      <span>A line about your practice <span className="hint">(optional)</span></span>
                      <textarea id="about" className="textarea" value={p.about} maxLength={600} onChange={(e) => up({ about: e.target.value })}
                        placeholder="What you treat most often, and how you like to work with patients." aria-invalid={!!err("about")} />
                      <span className="hint">{p.about.length} of 600 characters</span>
                    </label>
                  </>
                )}

                {step === 1 && (
                  <>
                    <Select id="council" label="Registered with" value={p.registration.council} onChange={(v) => upReg({ council: v })} options={COUNCILS} error={err("registration.council")} />
                    <div className="grid-2">
                      <Text id="regno" label="Registration number" value={p.registration.number} onChange={(v) => upReg({ number: v })} error={err("registration.number")} className="input mono" autoComplete="off" spellCheck={false} />
                      <Text id="regyear" label="Year of registration" value={p.registration.year} onChange={(v) => upReg({ year: v.replace(/\D/g, "").slice(0, 4) })} error={err("registration.year")} inputMode="numeric" placeholder="2012" />
                    </div>
                    <Text id="since" label="Practising since" value={p.practisingSince} onChange={(v) => up({ practisingSince: v.replace(/\D/g, "").slice(0, 4) })} error={err("practisingSince")} inputMode="numeric" placeholder="2013" hint="The year you started seeing patients independently. Used to show your experience." />

                    {p.additionalRegistrations.map((r, i) => (
                      <div className="repeat" key={i}>
                        <div className="repeat__head"><strong>Additional registration {i + 1}</strong><button type="button" className="link" onClick={() => delRow("additionalRegistrations", i)}>Remove</button></div>
                        <Select id={`ar-c-${i}`} label="Council" value={r.council} onChange={(v) => upList("additionalRegistrations", i, { council: v })} options={COUNCILS} error={err(`addreg.${i}.council`)} />
                        <div className="grid-2">
                          <Text id={`ar-n-${i}`} label="Number" value={r.number} onChange={(v) => upList("additionalRegistrations", i, { number: v })} error={err(`addreg.${i}.number`)} />
                          <Text id={`ar-y-${i}`} label="Year" value={r.year} onChange={(v) => upList("additionalRegistrations", i, { year: v.replace(/\D/g, "").slice(0, 4) })} inputMode="numeric" />
                        </div>
                      </div>
                    ))}
                    {p.additionalRegistrations.length < 5 && (
                      <button type="button" className="link" style={{ justifySelf: "start" }} onClick={() => addRow("additionalRegistrations", { council: "", number: "", year: "" })}>
                        Add another state registration
                      </button>
                    )}
                  </>
                )}

                {step === 2 && (
                  <>
                    {p.qualifications.map((q: Qualification, i) => (
                      <div className="repeat" key={i}>
                        <div className="repeat__head">
                          <strong>Degree {i + 1}</strong>
                          {p.qualifications.length > 1 && <button type="button" className="link" onClick={() => delRow("qualifications", i)}>Remove</button>}
                        </div>
                        <div className="grid-2">
                          <Select id={`q-d-${i}`} label="Degree" value={q.degree} onChange={(v) => upList("qualifications", i, { degree: v })} options={DEGREES} error={err(`qual.${i}.degree`)} />
                          <label className="field" htmlFor={`q-s-${i}`}>
                            <span>Specialty {q.degree === "MBBS" && <span className="hint">(not needed for MBBS)</span>}</span>
                            <input id={`q-s-${i}`} className="input" list="specialties" value={q.specialty} onChange={(e) => upList("qualifications", i, { specialty: e.target.value })} aria-invalid={!!err(`qual.${i}.specialty`)} disabled={q.degree === "MBBS"} />
                            {err(`qual.${i}.specialty`) && <span className="error-text">{err(`qual.${i}.specialty`)}</span>}
                          </label>
                        </div>
                        <Text id={`q-i-${i}`} label="College or institute" value={q.institution} onChange={(v) => upList("qualifications", i, { institution: v })} error={err(`qual.${i}.institution`)} placeholder="e.g. All India Institute of Medical Sciences, New Delhi" />
                        <div className="grid-2">
                          <Text id={`q-u-${i}`} label="University" value={q.university} onChange={(v) => upList("qualifications", i, { university: v })} placeholder="Optional" />
                          <Text id={`q-y-${i}`} label="Year passed" value={q.year} onChange={(v) => upList("qualifications", i, { year: v.replace(/\D/g, "").slice(0, 4) })} error={err(`qual.${i}.year`)} inputMode="numeric" />
                        </div>
                      </div>
                    ))}
                    <datalist id="specialties">{SPECIALTIES.map((s) => <option key={s} value={s} />)}</datalist>
                    <button type="button" className="link" style={{ justifySelf: "start" }}
                      onClick={() => addRow("qualifications", { degree: "", specialty: "", institution: "", university: "", year: "" })}>
                      Add another degree
                    </button>
                    <Select id="primary" label="What you mainly practise" value={p.primarySpecialty} onChange={(v) => up({ primarySpecialty: v })} options={SPECIALTIES} error={err("primarySpecialty")} />
                  </>
                )}

                {step === 3 && (
                  <>
                    {p.practices.map((x: Practice, i) => (
                      <div className="repeat" key={i}>
                        <div className="repeat__head">
                          <strong>{i === 0 ? "Main place of practice" : `Also practises at (${i + 1})`}</strong>
                          {p.practices.length > 1 && <button type="button" className="link" onClick={() => delRow("practices", i)}>Remove</button>}
                        </div>
                        <div className="grid-2">
                          <Text id={`p-h-${i}`} label="Hospital or clinic" value={x.hospital} onChange={(v) => upList("practices", i, { hospital: v })} error={err(`prac.${i}.hospital`)} />
                          <Text id={`p-r-${i}`} label="Your role" value={x.role} onChange={(v) => upList("practices", i, { role: v })} placeholder="Senior Consultant" />
                        </div>
                        <Text id={`p-a-${i}`} label="Address" value={x.address} onChange={(v) => upList("practices", i, { address: v })} placeholder="Building, street, area" />
                        <div className="grid-2">
                          <Text id={`p-c-${i}`} label="City" value={x.city} onChange={(v) => upList("practices", i, { city: v })} error={err(`prac.${i}.city`)} />
                          <Select id={`p-s-${i}`} label="State" value={x.state} onChange={(v) => upList("practices", i, { state: v })} options={STATES} error={err(`prac.${i}.state`)} />
                        </div>
                        <Text id={`p-t-${i}`} label="Consultation timings" value={x.timings} onChange={(v) => upList("practices", i, { timings: v })} placeholder="Mon to Sat, 10 am to 2 pm" />
                      </div>
                    ))}
                    {p.practices.length < 6 && (
                      <button type="button" className="link" style={{ justifySelf: "start" }}
                        onClick={() => addRow("practices", { hospital: "", role: "", city: "", state: "", address: "", timings: "" })}>
                        Add another hospital or clinic
                      </button>
                    )}
                    <div className="grid-2">
                      <Text id="fee" label="Consultation fee (₹)" value={p.consultationFee} onChange={(v) => up({ consultationFee: v.replace(/\D/g, "").slice(0, 6) })} error={err("consultationFee")} inputMode="numeric" placeholder="Optional" />
                      <Text id="phone" label="Clinic phone" value={p.clinicPhone} onChange={(v) => up({ clinicPhone: v })} error={err("clinicPhone")} type="tel" placeholder="Shown publicly" />
                    </div>
                    <div className="grid-2">
                      <Text id="email" label="Public email" value={p.publicEmail} onChange={(v) => up({ publicEmail: v })} error={err("publicEmail")} type="email" placeholder="Optional" />
                      <Text id="web" label="Website" value={p.website} onChange={(v) => up({ website: v })} placeholder="Optional" />
                    </div>
                    <TagInput id="members" label="Memberships" values={p.memberships} onChange={(v) => up({ memberships: v })} placeholder="Indian Medical Association, life member" />
                    <TagInput id="awards" label="Awards and honours" values={p.awards} onChange={(v) => up({ awards: v })} placeholder="Award, awarding body, year" />
                  </>
                )}

                {step === 4 && <Review p={p} onEdit={(s) => goTo(s)} />}

                {step === 4 && (
                  <label className="check" style={{ marginTop: "var(--space-md)" }}>
                    <input type="checkbox" checked={p.declaration} onChange={(e) => up({ declaration: e.target.checked })} aria-invalid={!!err("declaration")} />
                    <span>
                      I confirm these details are true and match my registration with the medical council. I agree to them
                      being shown publicly on my Know My Doctor profile.
                      {err("declaration") && <span className="error-text" style={{ display: "block" }}>{err("declaration")}</span>}
                    </span>
                  </label>
                )}
                {serverMsg && <p className="notice notice--error" role="alert">{serverMsg}</p>}

                <div className="wizard__nav">
                  {step > 0 ? <button type="button" className="btn btn--quiet" onClick={() => goTo(step - 1)}>Back</button> : <span />}
                  <span className="wizard__saved" aria-live="polite">{savedAt}</span>
                  <button type="submit" className="btn" disabled={pending} data-busy={pending}>
                    {step < 4 ? `Continue to ${STEP_TITLES[step + 1].toLowerCase()}` : pending ? "Submitting…" : "Submit my profile"}
                  </button>
                </div>
              </form>
          </div>
        </div>
      </main>
    </>
  );
}

function ReviewSection({ title, step, rows, onEdit }: { title: string; step: number; rows: [string, React.ReactNode][]; onEdit: (step: number) => void }) {
  return (
    <section>
      <div className="repeat__head" style={{ marginBottom: "var(--space-sm)" }}>
        <strong style={{ fontSize: "var(--text-lg)" }}>{title}</strong>
        <button type="button" className="link" onClick={() => onEdit(step)}>Edit</button>
      </div>
      <dl className="register">
        {rows.filter(([, v]) => v).map(([k, v]) => (
          <div className="register__row" key={k}><dt>{k}</dt><dd style={{ fontSize: "var(--text-md)" }}>{v}</dd></div>
        ))}
      </dl>
    </section>
  );
}

function Review({ p, onEdit }: { p: DoctorProfile; onEdit: (step: number) => void }) {
  return (
    <div style={{ display: "grid", gap: "var(--space-xl)" }}>
      <div className="photo-drop">
        <div className="portrait">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {p.photo ? <img src={p.photo} alt="" /> : <span className="portrait__initials" style={{ fontSize: "var(--text-2xl)" }}>{initials(p.fullName)}</span>}
        </div>
        <div>
          <p style={{ fontSize: "var(--text-xl)", fontWeight: 500 }}>{displayName(p)}</p>
          <p style={{ color: "var(--color-muted)" }}>{p.primarySpecialty}</p>
          <p style={{ color: "var(--color-muted)", fontSize: "var(--text-sm)" }}>{degreeLine(p)}</p>
        </div>
      </div>
      <ReviewSection onEdit={onEdit} title="About you" step={0} rows={[
        ["Date of birth", p.dob && `${formatDate(p.dob)}${p.showDob ? "" : " (only your age is shown)"}`],
        ["Gender", p.gender],
        ["Languages", p.languages.join(", ")],
        ["About", p.about],
      ]} />
      <ReviewSection onEdit={onEdit} title="Registration" step={1} rows={[
        ["Council", p.registration.council],
        ["Number", <span className="mono" key="n">{p.registration.number}</span>],
        ["Year", p.registration.year],
        ["Practising since", p.practisingSince],
        ...p.additionalRegistrations.map((r, i): [string, string] => [`Additional ${i + 1}`, `${r.number}, ${r.council}`]),
      ]} />
      <ReviewSection onEdit={onEdit} title="Degrees" step={2} rows={p.qualifications.map((q, i): [string, React.ReactNode] => [
        `${q.degree}${q.specialty ? `, ${q.specialty}` : ""}` || `Degree ${i + 1}`,
        `${q.institution}${q.university ? `, ${q.university}` : ""}, ${q.year}`,
      ])} />
      <ReviewSection onEdit={onEdit} title="Practice" step={3} rows={[
        ...p.practices.filter((x) => x.hospital).map((x, i): [string, string] => [x.role || `Practice ${i + 1}`, [x.hospital, x.city, x.state, x.timings].filter(Boolean).join(", ")]),
        ["Fee", p.consultationFee && `₹${p.consultationFee}`],
        ["Clinic phone", p.clinicPhone],
        ["Email", p.publicEmail],
        ["Website", p.website],
        ["Memberships", p.memberships.join("; ")],
        ["Awards", p.awards.join("; ")],
      ]} />
    </div>
  );
}

function Success({ code, profile }: { code: string; profile: DoctorProfile }) {
  const [svg, setSvg] = useState("");
  const url = useMemo(() => (typeof window === "undefined" ? "" : `${window.location.origin}/d/${code}`), [code]);

  useEffect(() => {
    QRCode.toString(url, { type: "svg", margin: 0, color: { dark: "#000000ff", light: "#00000000" } }).then((s) =>
      setSvg(s.replace(/stroke="#000000"/g, 'stroke="currentColor"')),
    );
  }, [url]);

  async function downloadPng() {
    const data = await QRCode.toDataURL(url, { width: 1200, margin: 2 });
    const a = document.createElement("a");
    a.href = data;
    a.download = `know-my-doctor-${code}.png`;
    a.click();
  }

  return (
    <main className="container success">
      <div style={{ display: "grid", gap: "var(--space-lg)", justifyItems: "start" }}>
        <Seal verified={false} />
        <h1 className="rise">Thank you, {displayName(profile)}</h1>
        <p className="lead rise" style={{ color: "var(--color-muted)", "--i": 1 } as React.CSSProperties}>
          Your profile is live with a pending mark. Once we check your registration number against the council register,
          it shows the verified seal. Edits made through this same link go back for a quick check.
        </p>
        <div className="hero__actions rise" style={{ "--i": 2, marginTop: 0 } as React.CSSProperties}>
          <Link className="btn" href={`/d/${code}/card`}>Print your QR card</Link>
          <Link className="link" href={`/d/${code}`}>See your profile</Link>
        </div>
      </div>
      <div style={{ display: "grid", gap: "var(--space-md)" }}>
        <div className="qr" style={{ background: "var(--color-paper-2)", padding: "var(--space-lg)" }} aria-label={`QR code for profile ${code}`} role="img" dangerouslySetInnerHTML={{ __html: svg }} />
        <p style={{ textAlign: "center" }}>Your code <span className="mono" style={{ fontSize: "var(--text-xl)" }}>{code}</span></p>
        <button className="btn btn--quiet" onClick={downloadPng}>Download QR as an image</button>
      </div>
    </main>
  );
}
