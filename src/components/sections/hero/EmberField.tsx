"use client";

import { useEffect, useRef, type MutableRefObject } from "react";

export type EmberControl = { intensity: number };

type Ember = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  size: number;
  hue: number;
};

/**
 * Sparks and embers drifting up off the arena floor. A canvas rather than DOM
 * nodes, so a few dozen particles cost one paint. `control.intensity` is read
 * every frame: the hero's scroll timeline raises it on impact for a burst.
 * Stops drawing when the hero is off screen, and renders nothing at all for
 * visitors who prefer reduced motion.
 */
export default function EmberField({
  control,
  className = "",
}: {
  control: MutableRefObject<EmberControl>;
  className?: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = el.getContext("2d");
    if (!ctx) return;

    const small = window.matchMedia("(max-width: 767px)").matches;
    const base = small ? 26 : 60;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let w = 0;
    let h = 0;
    const embers: Ember[] = [];

    const resize = () => {
      w = el.clientWidth;
      h = el.clientHeight;
      el.width = Math.round(w * dpr);
      el.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    // Most embers rise from the ring; a few kick up off the corners.
    const spawn = (burst: boolean): Ember => {
      const fromRing = burst || Math.random() < 0.75;
      const x = fromRing
        ? w * (0.5 + (Math.random() - 0.5) * (burst ? 0.22 : 0.7))
        : Math.random() < 0.5
          ? w * Math.random() * 0.2
          : w * (0.8 + Math.random() * 0.2);
      const y = fromRing ? h * (0.72 + Math.random() * 0.14) : h * (0.75 + Math.random() * 0.25);
      const speed = burst ? 2.2 + Math.random() * 3.2 : 0.35 + Math.random() * 0.9;
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * (burst ? 1.9 : 0.8);
      const max = burst ? 40 + Math.random() * 40 : 140 + Math.random() * 200;
      return {
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0,
        max,
        size: burst ? 0.8 + Math.random() * 1.4 : 0.6 + Math.random() * 1.8,
        hue: 18 + Math.random() * 26,
      };
    };

    let raf = 0;
    let running = false;
    let last = performance.now();

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min((now - last) / 16.67, 3);
      last = now;
      const intensity = control.current.intensity;

      // Keep the population near target; a high intensity adds a burst.
      const target = base * Math.min(intensity, 1.5);
      while (embers.length < target) embers.push(spawn(false));
      if (intensity > 1.6 && embers.length < base * 5) {
        const extra = Math.round((intensity - 1.5) * (small ? 3 : 6));
        for (let i = 0; i < extra; i++) embers.push(spawn(true));
      }

      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = "lighter";

      for (let i = embers.length - 1; i >= 0; i--) {
        const e = embers[i];
        e.life += dt;
        e.vx += (Math.random() - 0.5) * 0.05 * dt;
        e.vy += (e.max < 90 ? 0.06 : -0.002) * dt; // burst sparks arc and fall
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        const t = e.life / e.max;
        if (t >= 1 || e.y < -10 || e.x < -10 || e.x > w + 10) {
          embers.splice(i, 1);
          continue;
        }
        const alpha = Math.sin(Math.PI * t) * (e.max < 90 ? 1 : 0.85);
        const r = e.size;
        // A short streak along the direction of travel reads as a spark.
        ctx.strokeStyle = `hsla(${e.hue}, 100%, ${62 + (1 - t) * 20}%, ${alpha})`;
        ctx.lineWidth = r;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(e.x, e.y);
        ctx.lineTo(e.x - e.vx * 2.4, e.y - e.vy * 2.4);
        ctx.stroke();
        ctx.fillStyle = `hsla(${e.hue}, 100%, 60%, ${alpha * 0.25})`;
        ctx.beginPath();
        ctx.arc(e.x, e.y, r * 3, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const start = () => {
      if (running) return;
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    let inView = false;
    const io = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      if (inView) start();
      else stop();
    });
    io.observe(el);
    const onVisibility = () => (document.hidden || !inView ? stop() : start());
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      stop();
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [control]);

  return <canvas ref={canvas} className={className} aria-hidden />;
}
