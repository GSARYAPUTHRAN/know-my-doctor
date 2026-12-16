"use client";

import { useState } from "react";

export function ShareButton({ title }: { title: string }) {
  const [done, setDone] = useState(false);
  async function share() {
    const url = window.location.href.split("#")[0];
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch {
        /* user closed the sheet */
        return;
      }
    }
    await navigator.clipboard.writeText(url);
    setDone(true);
    setTimeout(() => setDone(false), 2000);
  }
  return (
    <>
      <button className="btn btn--quiet" onClick={share}>Share this profile</button>
      {done && <p className="toast" role="status">Link copied</p>}
    </>
  );
}
