"use client";

import { useRef } from "react";
import Image from "next/image";
import { gsap, ScrollTrigger, useGSAP, reveal, prefersReducedMotion } from "@/lib/gsap";
import { TIMELINE } from "@/lib/content";

/**
 * One station per milestone, in TIMELINE order. Each sits on the track and
 * the robot drives through it; the last, the final podium, is drawn larger
 * and the track ends on it. Sources: the PNGs beside each file, trimmed and
 * converted to webp.
 */
const ART = [
  { src: "/assets/images/timeline/registration-open.webp", width: 1200, height: 461 },
  { src: "/assets/images/timeline/registration-close.webp", width: 1200, height: 446 },
  { src: "/assets/images/timeline/mini-battle.webp", width: 1013, height: 964 },
  { src: "/assets/images/timeline/final-battle.webp", width: 1200, height: 1203 },
];

/** Where the track ends on the final podium, as a share of its height. */
const FINAL_STOP = 0.33;

/**
 * Bottom edge of the first gate's arch, as a share of the gate's height. The
 * track starts below it with the robot's whole body clear of the arch.
 */
const GATE_ARCH = 0.34;

/** Clear space between the arch and the parked robot, in pixels. */
const GATE_GAP = 10;

/** Height on screen (share of the viewport) where the robot rides. */
const READ_LINE = 0.55;

/** Band of the screen (top, bottom shares) the robot is never allowed to leave. */
const BAND = [0.2, 0.85] as const;

/**
 * The road to the arena: a track snakes down the page in S-bends through one
 * station per date, alternating sides, and ends on the final podium. The
 * robot drives the track level with the reading line, turning with each
 * bend; the track turns orange behind it and each station lights up the
 * moment the robot touches it.
 *
 * The page scrolls normally (no pin). The path is built from the stations'
 * measured positions, so it follows the layout at every screen size.
 */
export default function Timeline() {
  const root = useRef<HTMLElement>(null);
  const course = useRef<HTMLDivElement>(null);
  const track = useRef<SVGPathElement>(null);
  const fill = useRef<SVGPathElement>(null);
  const bot = useRef<HTMLSpanElement>(null);

  useGSAP(
    () => {
      reveal(".tl-head", {
        stagger: 0.1,
        scrollTrigger: { trigger: root.current, start: "top 80%" },
      });

      const box = course.current!;
      const base = track.current!;
      const lit = fill.current!;
      const robot = bot.current!;
      const rows = Array.from(box.querySelectorAll<HTMLElement>(".tl-row"));

      let total = 0;
      let samples: { len: number; y: number }[] = [];
      // Track length where the robot's nose first touches each station.
      let touchLens: number[] = [];
      let placed = false;

      // Build the S-track through the stations: straight down each side,
      // then a smooth bend across the gap to the other side.
      const measure = () => {
        const origin = box.getBoundingClientRect();
        // The robot drives nose first, turned side-on to its art, so its
        // reach ahead of (and behind) its centre is half its width.
        const nose = robot.offsetWidth / 2;
        const pts = rows.map((row) => {
          const r = row.getBoundingClientRect();
          const node = row.querySelector<HTMLElement>(".tl-node")!;
          const m = node.getBoundingClientRect();
          // Where the track stops on the station: its middle, the share of
          // its height given by data-stop (the final podium), or for the
          // start gate (data-under) far enough below the arch that the robot
          // clears it, whatever the robot's and the gate's sizes.
          const under = node.dataset.under;
          const y =
            under !== undefined
              ? m.top + m.height * Number(under) + nose + GATE_GAP
              : m.top + m.height * Number(node.dataset.stop ?? 0.5);
          return {
            x: m.left + m.width / 2 - origin.left,
            y: y - origin.top,
            artTop: m.top - origin.top,
            top: r.top - origin.top,
            bottom: r.bottom - origin.top,
          };
        });
        if (!pts.length) return;

        // Starts inside the first gate, so the robot never drives over it.
        let d = `M ${pts[0].x} ${pts[0].y}`;
        for (let i = 0; i < pts.length - 1; i++) {
          const a = pts[i];
          const b = pts[i + 1];
          const k = (b.top - Math.max(a.bottom, a.y)) * 0.6;
          const out = Math.max(a.bottom, a.y);
          d += ` L ${a.x} ${out} C ${a.x} ${out + k} ${b.x} ${b.top - k} ${b.x} ${b.top} L ${b.x} ${b.y}`;
        }
        base.setAttribute("d", d);
        lit.setAttribute("d", d);

        total = base.getTotalLength();
        lit.style.strokeDasharray = `${total}`;

        // Length along the track against height; the track only ever goes
        // down, so height can be turned back into a length by search.
        const n = 600;
        samples = Array.from({ length: n + 1 }, (_, i) => {
          const len = (total * i) / n;
          return { len, y: base.getPointAtLength(len).y };
        });
        touchLens = pts.map((p) => lengthAtY(Math.min(p.artTop - nose, p.y)));

        // First layout: put the robot straight where it belongs rather than
        // driving it there from the start of the track.
        target = targetLen();
        if (!placed) {
          pos.len = target;
          placed = true;
        }
        render();
      };

      const lengthAtY = (y: number) => {
        if (!samples.length) return 0;
        if (y <= samples[0].y) return 0;
        const last = samples[samples.length - 1];
        if (y >= last.y) return last.len;
        let lo = 0;
        let hi = samples.length - 1;
        while (hi - lo > 1) {
          const mid = (lo + hi) >> 1;
          if (samples[mid].y < y) lo = mid;
          else hi = mid;
        }
        const a = samples[lo];
        const b = samples[hi];
        const t = b.y === a.y ? 0 : (y - a.y) / (b.y - a.y);
        return a.len + (b.len - a.len) * t;
      };

      // Where along the track the robot is drawn, and where it is heading.
      //
      // Every frame it is pulled towards its target by a critically damped
      // spring, so it speeds up and slows down smoothly however the scroll
      // arrives, and never overshoots. Its speed is capped: a bend crosses
      // most of the screen in a short stretch of scroll, so there the robot
      // falls behind the reading line and catches up on the next straight,
      // though never so far behind that it leaves the screen (BAND).
      const pos = { len: 0 };
      let target = 0;
      let vel = 0;
      const reduce = prefersReducedMotion();
      // Track length per second, scaled with the screen so phones and wide
      // screens take a bend in about the same time.
      const maxSpeed = () => Math.max(320, box.clientWidth * 0.5);
      const STIFFNESS = 7;

      // Target: where the track crosses the reading line.
      const targetLen = () => {
        const top = box.getBoundingClientRect().top;
        return lengthAtY(window.innerHeight * READ_LINE - top);
      };
      const update = () => {
        if (!total) return;
        target = targetLen();
      };

      const tick = (_time: number, deltaMs: number) => {
        if (!total) return;
        // Read the target every frame rather than waiting on scroll events,
        // which can arrive late or not at all after a jump.
        target = targetLen();
        const diff = target - pos.len;
        // Capped step so a dropped frame cannot fling it.
        const dt = Math.min(deltaMs / 1000, 1 / 30);
        const turning = steer(dt);
        if (Math.abs(diff) < 0.2 && Math.abs(vel) < 1) {
          if (pos.len !== target || turning) {
            pos.len = target;
            vel = 0;
            render();
          }
          return;
        }
        // Reduced motion, or a jump (a nav link) far past it: no drive.
        if (reduce || Math.abs(diff) > window.innerHeight * 2.5) {
          heading = turn = diff < 0 ? 180 : 0;
          pos.len = target;
          vel = 0;
          render();
          return;
        }
        const prev = pos.len;
        vel += (STIFFNESS * STIFFNESS * diff - 2 * STIFFNESS * vel) * dt;
        // The further behind it is, the faster it may go, so after a fast
        // scroll it reaches the reader quickly; close up it keeps its
        // unhurried pace through the bends.
        const cap = maxSpeed() + Math.abs(diff) * 2.5;
        vel = Math.max(-cap, Math.min(cap, vel));
        pos.len += vel * dt;

        // However fast the page is scrolled, the robot is never left off
        // screen: it is held inside the visible band, so wherever the reader
        // stops it is in view and the track behind it is lit.
        const top = box.getBoundingClientRect().top;
        const minLen = lengthAtY(window.innerHeight * BAND[0] - top);
        const maxLen = lengthAtY(window.innerHeight * BAND[1] - top);
        if (pos.len < minLen || pos.len > maxLen) {
          pos.len = Math.min(Math.max(pos.len, minLen), maxLen);
          vel = 0;
        }

        // Which way it is driving, from how it actually moved this frame.
        const moved = pos.len - prev;
        if (moved < -0.4) heading = 180;
        else if (moved > 0.4) heading = 0;
        render();
      };
      gsap.ticker.add(tick);

      // Driving back up the track, the robot turns round to face the way it
      // goes rather than reversing: heading is the way it should face (0 down
      // the track, 180 back up), turn eases towards it.
      let heading = 0;
      let turn = 0;
      function steer(dt: number) {
        if (turn === heading) return false;
        turn += (heading - turn) * (1 - Math.exp(-dt * 9));
        if (Math.abs(heading - turn) < 0.5) turn = heading;
        return true;
      }

      const render = () => {
        if (!total) return;
        const len = Math.min(Math.max(pos.len, 0), total);

        const p = base.getPointAtLength(len);
        const ahead = base.getPointAtLength(Math.min(len + 2, total));
        const behind = base.getPointAtLength(Math.max(len - 2, 0));
        const angle = (Math.atan2(ahead.y - behind.y, ahead.x - behind.x) * 180) / Math.PI;
        robot.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -50%) rotate(${angle + turn}deg)`;
        lit.style.strokeDashoffset = `${total - len}`;

        let latest = -1;
        rows.forEach((row, i) => {
          const reached = touchLens[i] <= len + 1;
          row.dataset.reached = String(reached);
          if (reached) latest = i;
        });
        rows.forEach((row, i) => (row.dataset.current = String(i === latest)));
      };

      const st = ScrollTrigger.create({
        trigger: box,
        start: "top bottom",
        end: "bottom top",
        onUpdate: update,
        onRefresh: measure,
      });

      // Art loading or fonts swapping change the heights: re-measure.
      const observer = new ResizeObserver(measure);
      observer.observe(box);
      measure();

      return () => {
        observer.disconnect();
        st.kill();
        gsap.ticker.remove(tick);
      };
    },
    { scope: root }
  );

  return (
    <section ref={root} id="timeline" className="sec">
      <div className="shell">
        <div className="sec-head">
          <span className="tl-head sec-eyebrow">Timeline</span>
          <h2 className="tl-head sec-title">
            The road to the <em>arena</em>
          </h2>
          <p className="tl-head sec-lede">
            Four milestones from registration to the final bell. Miss the registration window
            and the next ring is in May.
          </p>
        </div>

        <div ref={course} className="tl-course mt-16 sm:mt-20">
          <svg className="tl-svg" aria-hidden>
            <path ref={track} className="tl-path" />
            <path ref={fill} className="tl-path tl-path--lit" />
          </svg>

          <ol className="tl-list">
            {TIMELINE.map((m, i) => {
              const final = i === TIMELINE.length - 1;
              return (
                <li
                  key={m.title}
                  className="tl-row"
                  data-side={final ? "center" : i % 2 ? "right" : "left"}
                  data-final={final || undefined}
                  data-reached="false"
                  data-current="false"
                >
                  {/* The station: sits on the track, which runs under it */}
                  <div
                    aria-hidden
                    className="tl-node tl-art"
                    data-stop={final ? FINAL_STOP : undefined}
                    data-under={i === 0 ? GATE_ARCH : undefined}
                  >
                    <Image
                      src={ART[i].src}
                      alt=""
                      width={ART[i].width}
                      height={ART[i].height}
                      sizes={final ? "(min-width: 1024px) 420px, 70vw" : "(min-width: 1024px) 320px, 40vw"}
                      draggable={false}
                    />
                  </div>

                  <article className={`tl-card panel ${final ? "panel--hot" : ""}`}>
                    <div className="tl-meta flex flex-wrap items-center gap-3">
                      <span className="label !text-orange">{m.date}</span>
                      {m.status === "next" && <span className="tag">Up next</span>}
                    </div>
                    <h3 className="tl-title mt-2 font-title font-black uppercase italic text-off-white">
                      {m.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-light-grey">{m.body}</p>
                  </article>

                  {/* Large date on the open side (wide screens) */}
                  {!final && (
                    <span aria-hidden className="tl-bigdate num">
                      {m.date.replace(/ \d{4}$/, "")}
                      <small>{m.date.match(/\d{4}$/)?.[0]}</small>
                    </span>
                  )}
                </li>
              );
            })}
          </ol>

          {/* The robot that drives the track. Art: public/assets/images/timeline-robot.png */}
          <span ref={bot} aria-hidden className="tl-bot">
            <Image
              src="/assets/images/timeline/robot-head.webp"
              alt=""
              width={240}
              height={223}
              loading="eager"
              draggable={false}
            />
          </span>
        </div>
      </div>
    </section>
  );
}
