export function Seal({ verified }: { verified: boolean }) {
  return (
    <svg className={`seal${verified ? "" : " seal--pending"}`} viewBox="0 0 120 120" role="img"
      aria-label={verified ? "Registration verified" : "Verification pending"}>
      <defs>
        <path id="seal-arc" d="M60 60 m-43 0 a43 43 0 1 1 86 0 a43 43 0 1 1 -86 0" />
      </defs>
      <circle className="seal__ring" cx="60" cy="60" r="56" />
      <circle className="seal__ring2" cx="60" cy="60" r="51" />
      <text>
        <textPath href="#seal-arc" startOffset="0">
          {verified
            ? "Registration checked against the medical council register"
            : "Awaiting a check against the medical council register"}
        </textPath>
      </text>
      {verified ? (
        <path className="seal__tick" d="M42 61 l12 12 l24 -26" />
      ) : (
        <path className="seal__tick" d="M60 42 v20 l12 8" />
      )}
    </svg>
  );
}
