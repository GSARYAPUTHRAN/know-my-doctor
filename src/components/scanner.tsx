"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import jsQR from "jsqr";

type Phase = "idle" | "starting" | "live" | "found" | "denied" | "unsupported";

const CODE_RE = /^[A-HJ-NP-Z2-9]{6}$/;

/**
 * Accepts any Know My Doctor profile or card link (…/d/CODE or …/d/CODE/card, from any host,
 * so cards printed from a preview or local copy still work) or a bare six-character code.
 */
export function codeFromScan(text: string): string | null {
  const raw = text.trim();
  try {
    const u = new URL(raw);
    const m = u.pathname.match(/\/d\/([A-Za-z0-9]{6})(?:\/card)?\/?$/);
    const code = m?.[1].toUpperCase();
    return code && CODE_RE.test(code) ? code : null;
  } catch {
    const c = raw.toUpperCase();
    return CODE_RE.test(c) ? c : null;
  }
}

interface Detector { detect(src: CanvasImageSource): Promise<{ rawValue: string }[]> }

export function Scanner() {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number>(0);
  const lastMiss = useRef(0);
  const [phase, setPhase] = useState<Phase>("idle");
  const [message, setMessage] = useState("");
  const [manual, setManual] = useState("");
  const [manualError, setManualError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const stop = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  useEffect(() => stop, [stop]);

  const go = useCallback(
    (code: string) => {
      stop();
      setPhase("found");
      router.push(`/d/${code}`);
    },
    [router, stop],
  );

  const handleText = useCallback(
    (text: string) => {
      const code = codeFromScan(text);
      if (code) return go(code), true;
      const now = Date.now();
      if (now - lastMiss.current > 2500) {
        lastMiss.current = now;
        setMessage("That code is not a Know My Doctor code. Look for the card at the clinic desk.");
      }
      return false;
    },
    [go],
  );

  const start = useCallback(async () => {
    setMessage("");
    if (!navigator.mediaDevices?.getUserMedia) {
      setPhase("unsupported");
      return;
    }
    setPhase("starting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 } },
        audio: false,
      });
      streamRef.current = stream;
      const video = videoRef.current!;
      video.srcObject = stream;
      await video.play();
      setPhase("live");

      const Native = (window as unknown as { BarcodeDetector?: new (o: object) => Detector }).BarcodeDetector;
      const detector = Native ? new Native({ formats: ["qr_code"] }) : null;
      const canvas = (canvasRef.current ??= document.createElement("canvas"));
      const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
      let busy = false;

      const tick = async () => {
        if (!streamRef.current) return;
        if (!busy && video.readyState >= 2) {
          busy = true;
          try {
            if (detector) {
              const found = await detector.detect(video);
              if (found[0] && handleText(found[0].rawValue)) return;
            } else {
              const scale = Math.min(1, 640 / video.videoWidth);
              canvas.width = Math.round(video.videoWidth * scale);
              canvas.height = Math.round(video.videoHeight * scale);
              ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
              const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
              const hit = jsQR(img.data, img.width, img.height, { inversionAttempts: "dontInvert" });
              if (hit && handleText(hit.data)) return;
            }
          } finally {
            busy = false;
          }
        }
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch (err) {
      stop();
      const name = (err as DOMException)?.name;
      setPhase(name === "NotAllowedError" || name === "SecurityError" ? "denied" : "unsupported");
    }
  }, [handleText, stop]);

  // If the patient already allowed the camera on an earlier visit, start scanning straight away.
  useEffect(() => {
    let cancelled = false;
    navigator.permissions
      ?.query({ name: "camera" as PermissionName })
      .then((p) => { if (!cancelled && p.state === "granted" && !streamRef.current) start(); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [start]);

  useEffect(() => {
    const onStart = () => { if (!streamRef.current) start(); };
    window.addEventListener("kmd:start-scan", onStart);
    return () => window.removeEventListener("kmd:start-scan", onStart);
  }, [start]);

  async function scanFile(file: File) {
    setMessage("");
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 1200 / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * scale);
    c.height = Math.round(bmp.height * scale);
    const ctx = c.getContext("2d")!;
    ctx.drawImage(bmp, 0, 0, c.width, c.height);
    const img = ctx.getImageData(0, 0, c.width, c.height);
    const hit = jsQR(img.data, img.width, img.height);
    if (!hit) setMessage("No code found in that photo. Try a closer, sharper picture.");
    else handleText(hit.data);
  }

  function submitManual(e: { preventDefault(): void }) {
    e.preventDefault();
    const c = manual.trim().toUpperCase();
    if (!CODE_RE.test(c)) {
      setManualError("Codes are six letters and numbers, printed under the QR.");
      return;
    }
    go(c);
  }

  const live = phase === "live";

  return (
    <div id="scan" className="scanner" style={{ display: "grid", gap: "var(--space-md)", justifyItems: "end" }}>
      <div className="viewfinder" data-live={live} data-found={phase === "found"}>
        <video ref={videoRef} playsInline muted aria-hidden={!live} style={{ opacity: live ? 1 : 0 }} />
        <div className="viewfinder__shade" />
        <div className="viewfinder__corners" aria-hidden="true"><i /><i /><i /><i /></div>
        <div className="viewfinder__sweep" aria-hidden="true" />

        {(phase === "idle" || phase === "starting") && (
          <div className="viewfinder__idle">
            <p>Point your camera at the QR code on your doctor&apos;s desk or prescription.</p>
            <button className="btn" onClick={start} disabled={phase === "starting"} data-busy={phase === "starting"}>
              {phase === "starting" ? "Opening camera…" : "Start camera"}
            </button>
          </div>
        )}
        {phase === "denied" && (
          <div className="viewfinder__idle" role="alert">
            <p>Camera access is blocked. Allow it in your browser settings, or upload a photo of the code.</p>
            <button className="btn" onClick={() => fileRef.current?.click()}>Upload a photo</button>
          </div>
        )}
        {phase === "unsupported" && (
          <div className="viewfinder__idle" role="alert">
            <p>This browser cannot open the camera here. Upload a photo of the code instead.</p>
            <button className="btn" onClick={() => fileRef.current?.click()}>Upload a photo</button>
          </div>
        )}
        {live && (
          <div className="viewfinder__toolbar">
            <span aria-live="polite">Looking for a code</span>
            <button className="btn btn--small" onClick={() => { stop(); setPhase("idle"); }}>Stop</button>
          </div>
        )}
        {phase === "found" && (
          <div className="viewfinder__found" role="status">
            <svg width="56" height="56" viewBox="0 0 56 56" aria-hidden="true" className="seal" style={{ color: "inherit", width: 56, height: 56 }}>
              <path className="seal__tick" d="M14 29 l9 9 l20 -21" />
            </svg>
            <span>Opening profile</span>
          </div>
        )}
      </div>

      <div style={{ width: "100%", maxWidth: 520 }}>
        {message && <p className="notice notice--error" role="alert" style={{ marginBottom: "var(--space-md)" }}>{message}</p>}
        <form className="code-entry" onSubmit={submitManual} noValidate>
          <label className="field">
            <span>Or type the code</span>
            <input
              className="input"
              value={manual}
              onChange={(e) => { setManual(e.target.value); setManualError(""); }}
              maxLength={6}
              placeholder="K7M2QX"
              autoComplete="off"
              spellCheck={false}
              aria-invalid={!!manualError}
              aria-describedby={manualError ? "code-err" : undefined}
            />
          </label>
          <button className="btn btn--quiet" type="submit">Open</button>
          <button type="button" className="link" onClick={() => fileRef.current?.click()}>Upload a photo</button>
        </form>
        {manualError && <p id="code-err" className="error-text" style={{ marginTop: "var(--space-xs)" }}>{manualError}</p>}
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => e.target.files?.[0] && scanFile(e.target.files[0])} />
      </div>
    </div>
  );
}
