"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { invite, type InviteState } from "./actions";
import { publicOrigin } from "@/lib/public-origin";

export function InviteForm() {
  const [state, action, pending] = useActionState<InviteState | undefined, FormData>(invite, undefined);
  const formRef = useRef<HTMLFormElement>(null);
  const [copied, setCopied] = useState(false);
  const [origin, setOrigin] = useState("");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOrigin(publicOrigin());
  }, []);
  useEffect(() => {
    if (state?.invite) formRef.current?.reset();
  }, [state]);

  const link = state?.invite ? `${origin}/onboard/${state.invite.token}` : "";
  const message = state?.invite
    ? `Hello ${state.invite.name}, please fill in your Know My Doctor profile so patients can see your verified credentials: ${link}`
    : "";
  const contact = state?.invite?.contact ?? "";
  const phone = contact.replace(/[^\d]/g, "");
  const isEmail = contact.includes("@");

  async function copy() {
    await navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <section className="invite-box" aria-labelledby="invite-h">
      <h2 id="invite-h" style={{ fontSize: "var(--text-2xl)" }}>Invite a doctor</h2>
      <form ref={formRef} action={action} noValidate>
        <label className="field">
          <span>Doctor&apos;s name</span>
          <input className="input" name="name" required placeholder="Full name" aria-invalid={!!state?.error} />
        </label>
        <label className="field">
          <span>Mobile or email <span className="hint">(optional, to send the link)</span></span>
          <input className="input" name="contact" placeholder="+91 98xxx xxxxx" />
        </label>
        <button className="btn" disabled={pending} data-busy={pending}>{pending ? "Creating…" : "Create invite link"}</button>
      </form>
      {state?.error && <p className="error-text" role="alert">{state.error}</p>}
      {state?.invite && (
        <div className="invite-result" role="status">
          <span className="label">Private link for {state.invite.name}</span>
          <code>{link}</code>
          <div className="actions">
            <button className="btn btn--small" onClick={copy}>{copied ? "Copied" : "Copy link"}</button>
            <a className="btn btn--small btn--quiet" target="_blank" rel="noreferrer"
              href={`https://wa.me/${phone.length >= 10 ? (phone.length === 10 ? "91" + phone : phone) : ""}?text=${encodeURIComponent(message)}`}>
              Send on WhatsApp
            </a>
            {isEmail && (
              <a className="btn btn--small btn--quiet"
                href={`mailto:${contact}?subject=${encodeURIComponent("Your Know My Doctor profile")}&body=${encodeURIComponent(message)}`}>
                Send by email
              </a>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
