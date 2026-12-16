"use client";

/** Scrolls to the viewfinder and asks the scanner to open the camera. */
export function ScanButton() {
  return (
    <a
      className="btn"
      href="#scan"
      onClick={() => window.dispatchEvent(new Event("kmd:start-scan"))}
    >
      Scan a code
    </a>
  );
}
