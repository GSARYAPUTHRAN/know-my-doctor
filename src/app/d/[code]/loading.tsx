export default function Loading() {
  return (
    <main className="container" aria-busy="true" aria-label="Loading profile">
      <div className="profile-head">
        <div className="portrait skeleton" />
        <div style={{ display: "grid", gap: "var(--space-sm)" }}>
          <div className="skeleton" style={{ height: 56, width: "70%" }} />
          <div className="skeleton" style={{ height: 22, width: "40%" }} />
        </div>
      </div>
      <div className="register">
        {[0, 1, 2, 3].map((k) => (
          <div className="register__row" key={k}>
            <div className="skeleton" style={{ height: 16, width: "60%" }} />
            <div className="skeleton" style={{ height: 22, width: "50%" }} />
          </div>
        ))}
      </div>
    </main>
  );
}
