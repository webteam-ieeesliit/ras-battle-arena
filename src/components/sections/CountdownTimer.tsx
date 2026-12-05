"use client";

import { useEffect, useState } from "react";
import Counter from "@/components/ui/Counter";

type Unit = { key: string; label: string; value: number };

function remaining(targetMs: number) {
  const diff = Math.max(0, targetMs - Date.now());
  return {
    days: Math.floor(diff / 86_400_000),
    hours: Math.floor((diff % 86_400_000) / 3_600_000),
    mins: Math.floor((diff % 3_600_000) / 60_000),
    secs: Math.floor((diff % 60_000) / 1000),
  };
}

export default function CountdownTimer({ targetISO }: { targetISO: string }) {
  const targetMs = new Date(targetISO).getTime();
  // Rendered empty on the server: the clock only exists once we know the
  // visitor's current time, so markup matches on hydration.
  const [time, setTime] = useState<ReturnType<typeof remaining> | null>(null);

  useEffect(() => {
    setTime(remaining(targetMs));
    const id = setInterval(() => setTime(remaining(targetMs)), 1000);
    return () => clearInterval(id);
  }, [targetMs]);

  const units: Unit[] = [
    { key: "days", label: "Days", value: time?.days ?? 0 },
    { key: "hours", label: "Hours", value: time?.hours ?? 0 },
    { key: "mins", label: "Minutes", value: time?.mins ?? 0 },
    { key: "secs", label: "Seconds", value: time?.secs ?? 0 },
  ];

  return (
    <div className="relative isolate">
      {/* Colour behind the tiles, so the glass has something to blur. */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <span className="absolute left-[8%] top-1/2 h-24 w-24 -translate-y-1/2 rounded-full bg-orange/60 blur-2xl sm:h-32 sm:w-32" />
        <span className="absolute left-[42%] top-0 h-20 w-20 rounded-full bg-amber/45 blur-2xl sm:h-28 sm:w-28" />
        <span className="absolute bottom-0 right-[10%] h-24 w-24 rounded-full bg-orange/50 blur-2xl sm:h-32 sm:w-32" />
      </div>

      <div className="flex items-stretch justify-center gap-2 sm:gap-3">
        {units.map((unit) => (
          <Tile key={unit.key} unit={unit} ready={time !== null} />
        ))}
      </div>
    </div>
  );
}

function Tile({ unit, ready }: { unit: Unit; ready: boolean }) {
  return (
    <div className="card-bento card-frost min-w-[72px] flex-1 px-3 py-4 text-center sm:min-w-[96px] sm:px-5 sm:py-5">
      <div
        className="flex h-[1em] items-center justify-center font-display text-3xl leading-none text-amber sm:text-5xl"
        style={{ filter: "drop-shadow(0 0 14px rgba(255,180,0,0.35))" }}
      >
        {ready ? (
          <Counter
            value={unit.value}
            minDigits={2}
            direction="down"
            fontSize="inherit"
          />
        ) : (
          "--"
        )}
      </div>
      <span className="mt-2.5 block text-[0.6rem] uppercase tracking-[0.22em] text-muted-grey sm:text-[0.68rem]">
        {unit.label}
      </span>
    </div>
  );
}
