"use client";

import { useEffect, useState } from "react";
import type { Next } from "../lib/contest";

/* Time left until the next real Codeforces round. */
export function Countdown({ next }: { next: Next }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, []);
  if (!next || (now && now > next.start)) return null;
  const s = now ? Math.floor((next.start - now) / 1000) : 0;
  const two = (v: number) => String(v).padStart(2, "0");
  const d = Math.floor(s / 86400);
  return (
    <p className="count">
      <span className="count__time" role="timer" suppressHydrationWarning>
        {now ? `${d ? `${d}d ` : ""}${two(Math.floor(s / 3600) % 24)}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}` : "--:--:--"}
      </span>
      <span>until {next.name}</span>
    </p>
  );
}
