"use client";

import { useEffect, useState } from "react";

export function OriginLine() {
  const [origin, setOrigin] = useState("https://primer.localhost");
  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);
  return <code>{origin}</code>;
}
