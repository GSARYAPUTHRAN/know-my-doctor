export default function Loading() {
  return (
    <main className="container" aria-busy="true" aria-label="Loading">
      <div className="skeleton" style={{ height: 48, width: 240, marginBlock: "var(--space-xl) var(--space-lg)" }} />
      <div className="skeleton" style={{ height: 140 }} />
      <div style={{ display: "grid", gap: "var(--space-sm)", marginTop: "var(--space-xl)" }}>
        {[0, 1, 2, 3, 4].map((k) => <div key={k} className="skeleton" style={{ height: 56 }} />)}
      </div>
    </main>
  );
}
