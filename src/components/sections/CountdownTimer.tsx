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
    <div className="cd-grid">
      {units.map((unit) => (
        <Tile key={unit.key} unit={unit} ready={time !== null} />
      ))}
    </div>
  );
}

function Tile({ unit, ready }: { unit: Unit; ready: boolean }) {
  return (
    <div className="cd-unit panel">
      <div className="num">
        {ready ? (
          <Counter value={unit.value} minDigits={2} direction="down" fontSize="inherit" />
        ) : (
          "--"
        )}
      </div>
      <span className="label">{unit.label}</span>
    </div>
  );
}
