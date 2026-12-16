import { Suspense } from "react";
import Link from "next/link";
import { TopBar, Footer } from "@/components/chrome";
import { searchPublic } from "@/lib/db";
import { degreeLine, displayName, initials } from "@/lib/format";

export const metadata = { title: "Find a doctor" };

async function Results({ searchParams }: { searchParams: PageProps<"/find">["searchParams"] }) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  if (!q.trim()) {
    return <p style={{ color: "var(--color-muted)", marginTop: "var(--space-xl)" }}>Type a name, specialty, hospital, city or registration number.</p>;
  }
  const results = await searchPublic(q);
  if (results.length === 0) {
    return (
      <div className="empty" style={{ marginTop: "var(--space-xl)" }}>
        <h3>No verified doctor matches &ldquo;{q}&rdquo;</h3>
        <p>Try fewer words, or scan the code at the clinic instead.</p>
        <Link className="link" href="/#scan">Scan a code</Link>
      </div>
    );
  }
  return (
    <ul className="register" style={{ marginTop: "var(--space-xl)" }}>
      {results.map((d, i) => {
        const p = d.profile!;
        const where = p.practices.find((x) => x.hospital);
        return (
          <li key={d.id} className="rise" style={{ "--i": i } as React.CSSProperties}>
            <Link href={`/d/${d.code}`} className="result-row">
              <span className="result-row__pic" aria-hidden="true">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {p.photo ? <img src={p.photo} alt="" /> : initials(p.fullName)}
              </span>
              <span>
                <span className="result-row__name">{displayName(p)}</span>
                <span className="sub">{p.primarySpecialty}, {degreeLine(p)}</span>
              </span>
              <span className="sub" style={{ textAlign: "right" }}>{where ? `${where.hospital}, ${where.city}` : ""}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export default function FindPage({ searchParams }: PageProps<"/find">) {
  return (
    <>
      <TopBar current="find" />
      <main className="container section">
        <h1>Find a doctor</h1>
        <SearchForm searchParams={searchParams} />
        <Suspense fallback={<div className="skeleton" style={{ height: 240, marginTop: "var(--space-xl)" }} />}>
          <Results searchParams={searchParams} />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}

function SearchForm({ searchParams }: { searchParams: PageProps<"/find">["searchParams"] }) {
  return (
    <Suspense fallback={<SearchFields q="" />}>
      <SearchFieldsAsync searchParams={searchParams} />
    </Suspense>
  );
}

async function SearchFieldsAsync({ searchParams }: { searchParams: PageProps<"/find">["searchParams"] }) {
  const sp = await searchParams;
  return <SearchFields q={typeof sp.q === "string" ? sp.q : ""} />;
}

function SearchFields({ q }: { q: string }) {
  return (
    <form className="searchbar" role="search" action="/find">
      <label className="visually-hidden" htmlFor="q">Search doctors</label>
      <input id="q" className="input" name="q" defaultValue={q} placeholder="Name, specialty, city or registration number" autoFocus />
      <button className="btn" type="submit">Search</button>
    </form>
  );
}
