export default function Loading() {
  return (
    <main className="container wizard" aria-busy="true" aria-label="Loading your form">
      <div style={{ display: "grid", gap: "var(--space-sm)" }}>
        {[0, 1, 2, 3, 4].map((k) => <div key={k} className="skeleton" style={{ height: 40 }} />)}
      </div>
      <div style={{ display: "grid", gap: "var(--space-lg)" }}>
        <div className="skeleton" style={{ height: 56, width: "60%" }} />
        {[0, 1, 2].map((k) => <div key={k} className="skeleton" style={{ height: 64 }} />)}
      </div>
    </main>
  );
}
