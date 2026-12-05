/**
 * Turns the extracted battle-video frames into the web-ready sequence the
 * hero canvas plays.
 *
 *   Source: public/hero-video-frames/*.png   (kept untouched)
 *   Output: public/hero-frames/desktop/frame-001.webp ...  full size
 *           public/hero-frames/mobile/frame-001.webp  ...  lighter set for phones
 *           public/hero-frames/manifest.json            frame count and sizes
 *
 * Frames are ordered by the last number in each file name, so
 * "ezgif-frame-7.png" sorts before "ezgif-frame-10.png".
 *
 * Run after replacing the PNGs:  npm run frames
 */
import { readdir, mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const ROOT = path.resolve(import.meta.dirname, "..");
const SRC = path.join(ROOT, "public", "hero-video-frames");
const OUT = path.join(ROOT, "public", "hero-frames");

const SETS = [
  { name: "desktop", width: 1280, quality: 86 },
  { name: "mobile", width: 854, quality: 80 },
];

const frameNumber = (file) => {
  const all = file.match(/\d+/g);
  return all ? Number(all[all.length - 1]) : NaN;
};

const files = (await readdir(SRC))
  .filter((f) => /\.png$/i.test(f))
  .sort((a, b) => frameNumber(a) - frameNumber(b));

if (files.length === 0) throw new Error(`No PNG frames found in ${SRC}`);
if (files.some((f) => Number.isNaN(frameNumber(f)))) {
  throw new Error("Every frame name needs a number giving its position, e.g. frame-001.png");
}

const first = await sharp(path.join(SRC, files[0])).metadata();
const manifest = {
  count: files.length,
  // Width and height of the source frames; the canvas keeps this aspect ratio.
  width: first.width,
  height: first.height,
  pad: 3,
  sets: {},
};

await rm(OUT, { recursive: true, force: true });

for (const set of SETS) {
  const dir = path.join(OUT, set.name);
  await mkdir(dir, { recursive: true });
  const width = Math.min(set.width, first.width);
  let bytes = 0;

  // A few at a time keeps memory flat however long the sequence is.
  const queue = files.map((file, i) => ({ file, i }));
  const worker = async () => {
    for (let job = queue.shift(); job; job = queue.shift()) {
      const name = `frame-${String(job.i + 1).padStart(manifest.pad, "0")}.webp`;
      const info = await sharp(path.join(SRC, job.file))
        .resize({ width, withoutEnlargement: true })
        .webp({ quality: set.quality, effort: 5, smartSubsample: true })
        .toFile(path.join(dir, name));
      bytes += info.size;
    }
  };
  await Promise.all(Array.from({ length: 4 }, worker));

  manifest.sets[set.name] = {
    width,
    height: Math.round((width / first.width) * first.height),
  };
  console.log(`${set.name}: ${files.length} frames, ${(bytes / 1024 / 1024).toFixed(2)} MB`);
}

await writeFile(path.join(OUT, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
console.log(`Wrote ${path.relative(ROOT, path.join(OUT, "manifest.json"))}`);
