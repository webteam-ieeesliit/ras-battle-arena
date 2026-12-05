/**
 * Plays an image sequence on a <canvas>, positioned by a 0..1 progress value
 * rather than by time. Lives outside React: the hero creates one player and
 * calls setProgress() from its ScrollTrigger timeline, so scrolling never
 * triggers a React render.
 *
 * Loading
 *   - Frame 1 loads first, so the hero shows the arena as early as possible.
 *   - The rest load coarse-to-fine (every 8th frame, then every 4th, 2nd,
 *     then the remainder) with a small, fixed number of requests in flight.
 *     Early in loading a scrub therefore shows a nearby frame rather than
 *     nothing.
 *   - Each file is decoded to an ImageBitmap off the main thread where the
 *     browser supports it (an <img> + decode() otherwise), so drawing never
 *     stalls on decoding.
 *
 * Drawing
 *   - One draw per animation frame at most, and only when something changed.
 *   - Always one whole frame, the nearest to the position. Cross-fading two
 *     frames of a short sequence shows both robots at once (ghosting), so
 *     smoothness comes from the scrub easing in the hero instead.
 *   - Cover-fit with a focal point, never stretched. `minVisibleWidth` caps
 *     the zoom on narrow screens so both robots stay in shot.
 */

export type FrameManifest = {
  count: number;
  width: number;
  height: number;
  pad: number;
  sets: Record<string, { width: number; height: number }>;
};

type Frame = ImageBitmap | HTMLImageElement;

export type FramePlayerOptions = {
  canvas: HTMLCanvasElement;
  /** Folder holding manifest.json and one folder per set, e.g. "/hero-frames". */
  base: string;
  manifest: FrameManifest;
  set: string;
  /** Load only these frames (1-based). Used for the reduced-motion still. */
  only?: number[];
  /** Horizontal and vertical focus for the cover crop, 0..1. */
  focusX?: number;
  focusY?: number;
  /** Fraction of the frame width that must stay visible (narrow screens). */
  minVisibleWidth?: number;
  /** Fraction of frames needed before the sequence counts as ready. */
  readyRatio?: number;
  concurrency?: number;
  background?: string;
  onProgress?: (loaded: number, total: number) => void;
  onReady?: () => void;
  onError?: () => void;
};

export class FramePlayer {
  private o: Required<Omit<FramePlayerOptions, "only" | "onProgress" | "onReady" | "onError">> &
    Pick<FramePlayerOptions, "only" | "onProgress" | "onReady" | "onError">;
  private ctx: CanvasRenderingContext2D;
  private frames: (Frame | null)[];
  private position = 0;
  private drawn = -1;
  private raf = 0;
  private loaded = 0;
  private failed = 0;
  private ready = false;
  private destroyed = false;
  private abort = new AbortController();
  private ro: ResizeObserver;
  // Cover-fit geometry, recomputed only on resize.
  private dw = 0;
  private dh = 0;
  private dx = 0;
  private dy = 0;
  private cw = 0;
  private ch = 0;

  constructor(options: FramePlayerOptions) {
    this.o = {
      focusX: 0.5,
      focusY: 0.5,
      minVisibleWidth: 0,
      readyRatio: 0.35,
      concurrency: 6,
      background: "#0b0c10",
      ...options,
    };
    const ctx = options.canvas.getContext("2d", { alpha: false });
    if (!ctx) throw new Error("Canvas 2D is not available");
    this.ctx = ctx;
    this.frames = new Array(options.manifest.count).fill(null);

    this.ro = new ResizeObserver(([entry]) => {
      const box = entry.contentRect;
      this.resize(box.width, box.height);
    });
    this.ro.observe(options.canvas);

    void this.load();
  }

  get count() {
    return this.frames.length;
  }

  /** Scrub position: 0 shows the first frame, 1 the last. */
  setProgress(progress: number) {
    const p = Math.min(Math.max(progress, 0), 1);
    const next = p * (this.frames.length - 1);
    if (next === this.position) return;
    this.position = next;
    this.request();
  }

  destroy() {
    this.destroyed = true;
    this.abort.abort();
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    // Hand decoded pixels back to the browser straight away.
    for (const f of this.frames) if (f && "close" in f) f.close();
    this.frames.fill(null);
  }

  // ---------------------------------------------------------------- layout

  private resize(cssW: number, cssH: number) {
    if (!cssW || !cssH) return;
    const { canvas, manifest } = this.o;
    // The frames are at most 1280px wide; a backing store at CSS size keeps
    // fill cost low without visible loss. Phones get their device ratio
    // (capped) because the frame is drawn smaller than the screen there.
    const dpr = cssW < 768 ? Math.min(window.devicePixelRatio || 1, 2) : 1;
    const w = Math.round(cssW * dpr);
    const h = Math.round(cssH * dpr);
    if (w !== canvas.width || h !== canvas.height) {
      canvas.width = w;
      canvas.height = h;
    }
    this.cw = w;
    this.ch = h;

    // Cover, but never zoom in so far that less than minVisibleWidth of the
    // frame's width is on screen.
    const iw = manifest.width;
    const ih = manifest.height;
    let scale = Math.max(w / iw, h / ih);
    if (this.o.minVisibleWidth > 0) scale = Math.min(scale, w / (iw * this.o.minVisibleWidth));
    this.dw = iw * scale;
    this.dh = ih * scale;
    this.dx = (w - this.dw) * this.o.focusX;
    this.dy = (h - this.dh) * this.o.focusY;

    this.drawn = -1;
    this.request();
  }

  // --------------------------------------------------------------- drawing

  private request() {
    if (!this.raf && !this.destroyed) this.raf = requestAnimationFrame(this.draw);
  }

  private nearestLoaded(i: number): number {
    const n = this.frames.length;
    for (let d = 0; d < n; d++) {
      if (i - d >= 0 && this.frames[i - d]) return i - d;
      if (i + d < n && this.frames[i + d]) return i + d;
    }
    return -1;
  }

  private draw = () => {
    this.raf = 0;
    if (!this.cw) return;

    const last = this.frames.length - 1;
    const i = Math.round(Math.min(Math.max(this.position, 0), last));
    const a = this.frames[i] ? i : this.nearestLoaded(i);
    if (a < 0) return; // nothing decoded yet: keep whatever is on screen

    // Skip the draw if the picture would not change.
    if (a === this.drawn) return;
    this.drawn = a;

    const ctx = this.ctx;
    const covers = this.dx <= 0 && this.dy <= 0 && this.dx + this.dw >= this.cw && this.dy + this.dh >= this.ch;
    if (!covers) {
      ctx.fillStyle = this.o.background;
      ctx.fillRect(0, 0, this.cw, this.ch);
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(this.frames[a]!, this.dx, this.dy, this.dw, this.dh);
    if (!covers) this.featherEdges();
  };

  /** Where the frame stops short of the canvas, fade it into the page. */
  private featherEdges() {
    const ctx = this.ctx;
    const band = Math.min(this.dh * 0.22, 160);
    const top = Math.max(this.dy, 0);
    const bottom = Math.min(this.dy + this.dh, this.ch);
    if (this.dy > 0) {
      const g = ctx.createLinearGradient(0, top, 0, top + band);
      g.addColorStop(0, this.o.background);
      g.addColorStop(1, "rgba(11,12,16,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, top, this.cw, band);
    }
    if (bottom < this.ch) {
      const g = ctx.createLinearGradient(0, bottom - band, 0, bottom);
      g.addColorStop(0, "rgba(11,12,16,0)");
      g.addColorStop(1, this.o.background);
      ctx.fillStyle = g;
      ctx.fillRect(0, bottom - band, this.cw, band);
    }
  }

  // --------------------------------------------------------------- loading

  private url(index: number) {
    const { base, set, manifest } = this.o;
    return `${base}/${set}/frame-${String(index + 1).padStart(manifest.pad, "0")}.webp`;
  }

  /** Frame 1, then every 8th, 4th, 2nd, then the rest. */
  private order(): number[] {
    const n = this.frames.length;
    if (this.o.only) return this.o.only.map((f) => f - 1).filter((i) => i >= 0 && i < n);
    const seen = new Set<number>([0, n - 1]);
    const out = [0, n - 1];
    for (const step of [8, 4, 2, 1]) {
      for (let i = 0; i < n; i += step) {
        if (!seen.has(i)) {
          seen.add(i);
          out.push(i);
        }
      }
    }
    return out;
  }

  private async decode(index: number): Promise<Frame> {
    const res = await fetch(this.url(index), { signal: this.abort.signal });
    if (!res.ok) throw new Error(`Frame ${index + 1}: HTTP ${res.status}`);
    const blob = await res.blob();
    if (typeof createImageBitmap === "function") return createImageBitmap(blob);
    const img = new Image();
    const src = URL.createObjectURL(blob);
    try {
      img.src = src;
      await img.decode();
      return img;
    } finally {
      URL.revokeObjectURL(src);
    }
  }

  private async load() {
    const queue = this.order();
    const total = queue.length;
    const needed = this.o.only ? total : Math.max(1, Math.ceil(total * this.o.readyRatio));

    const fetchOne = async (i: number) => {
      try {
        const frame = await this.decode(i);
        if (this.destroyed) {
          if ("close" in frame) frame.close();
          return;
        }
        this.frames[i] = frame;
        this.loaded++;
        this.drawn = -1;
        this.request();
      } catch {
        if (this.destroyed) return;
        this.failed++;
      }
      this.o.onProgress?.(this.loaded, total);
      if (!this.ready && this.loaded >= needed && this.nearestLoaded(0) >= 0) {
        this.ready = true;
        this.o.onReady?.();
      }
    };
    const worker = async () => {
      for (let i = queue.shift(); i !== undefined && !this.destroyed; i = queue.shift()) {
        await fetchOne(i);
      }
    };

    // The opening shot on its own first, then the rest a few at a time.
    const first = queue.shift();
    if (first !== undefined) await fetchOne(first);
    await Promise.all(Array.from({ length: this.o.concurrency }, worker));

    if (!this.destroyed && this.loaded === 0) this.o.onError?.();
  }
}
