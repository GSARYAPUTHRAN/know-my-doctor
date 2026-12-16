export default function Loading() {
  return (
    <main className="container section" aria-busy="true" aria-label="Loading card">
      <div className="qr-card">
        <div className="skeleton" style={{ height: 48, width: "70%", justifySelf: "center" }} />
        <div className="skeleton" style={{ aspectRatio: "1", width: "72%", justifySelf: "center" }} />
      </div>
    </main>
  );
}
