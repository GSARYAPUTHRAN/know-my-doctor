import Link from "next/link";

export function Mark({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <rect x="1.5" y="1.5" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M12 6v12M6 12h12" stroke="currentColor" strokeWidth="2.5" />
    </svg>
  );
}

export function TopBar({
  current,
  links = [
    { href: "/#scan", label: "Scan a code", key: "scan" },
    { href: "/find", label: "Find a doctor", key: "find" },
  ],
  right,
}: {
  current?: string;
  links?: { href: string; label: string; key: string }[];
  right?: React.ReactNode;
}) {
  return (
    <header className="topbar">
      <div className="container topbar__inner">
        <Link href="/" className="wordmark">
          <Mark />
          Know My Doctor
        </Link>
        <nav aria-label="Main">
          {links.map((l) => (
            <Link key={l.key} href={l.href} className="navlink" data-key={l.key} aria-current={current === l.key ? "page" : undefined}>
              {l.label}
            </Link>
          ))}
          {right}
        </nav>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <p className="footer__mast">Know My Doctor</p>
        <div className="footer__row">
          <p>
            Details are supplied by each doctor and checked against the medical council register. They are not
            medical advice.
          </p>
          <nav aria-label="Footer">
            <Link className="navlink" href="/#scan">Scan</Link>
            <Link className="navlink" href="/find">Find a doctor</Link>
            <Link className="navlink" href="/admin">Team sign-in</Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}
