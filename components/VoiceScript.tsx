"use client";

import { useEffect, useState } from "react";
import { ELEVENLABS_WIDGET_SCRIPT } from "@/lib/config";

export function VoiceScript() {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${ELEVENLABS_WIDGET_SCRIPT}"]`,
    );
    if (existing) return;
    const script = document.createElement("script");
    script.src = ELEVENLABS_WIDGET_SCRIPT;
    script.async = true;
    script.type = "text/javascript";
    script.onerror = () => setFailed(true);
    document.body.appendChild(script);
  }, []);

  if (!failed) return null;
  return (
    <p className="warn" role="status">
      Glasovnega agenta trenutno ni mogoče naložiti. Osvežite stran.
    </p>
  );
}
