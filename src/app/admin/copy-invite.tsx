"use client";

import { useState } from "react";
import { publicOrigin } from "@/lib/public-origin";

export function CopyInvite({ token }: { token: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      className="btn btn--small btn--quiet"
      onClick={async () => {
        await navigator.clipboard.writeText(`${publicOrigin()}/onboard/${token}`);
        setDone(true);
        setTimeout(() => setDone(false), 1800);
      }}
    >
      {done ? "Copied" : "Copy invite link"}
    </button>
  );
}
