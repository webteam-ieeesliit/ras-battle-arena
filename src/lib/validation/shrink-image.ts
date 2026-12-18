/**
 * Makes a large photo smaller in the browser before it is uploaded (BA-18).
 * BROWSER CODE ONLY. The server still decodes and re-saves everything it receives;
 * this only lets a 6 MB phone photo through a 4 MB upload limit.
 *
 * Photos are saved as JPEG at 85%, which looks the same on a document. A PNG (a bank
 * app screenshot) stays a lossless PNG unless it is really a photo and still too big.
 * Nothing is ever enlarged, and a small picture is left exactly as it is.
 */
import { SLIP_MAX_SIDE, SLIP_QUALITY } from "./payment-slip-rules";

/** Pictures at or below this size and dimensions are sent untouched. */
const LEAVE_ALONE_BYTES = 1_500_000;

function toBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

/** The same picture, smaller when that helps. Any problem returns the original file for the server to judge. */
export async function shrinkSlipImage(file: File): Promise<File> {
  if (typeof createImageBitmap !== "function") return file;
  let bitmap: ImageBitmap;
  try {
    // "from-image" turns a sideways phone photo upright, as the server does.
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    return file;
  }

  try {
    const longSide = Math.max(bitmap.width, bitmap.height);
    if (longSide <= SLIP_MAX_SIDE && file.size <= LEAVE_ALONE_BYTES) return file;

    const scale = Math.min(1, SLIP_MAX_SIDE / longSide);
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) return file;

    let blob: Blob | null = null;
    if (file.type === "image/png") {
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      blob = await toBlob(canvas, "image/png");
      if (blob && blob.size > LEAVE_ALONE_BYTES) blob = null; // a photo saved as PNG: use JPEG below
    }
    if (!blob) {
      // JPEG has no transparency, so paint white first.
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      blob = await toBlob(canvas, "image/jpeg", SLIP_QUALITY / 100);
    }
    if (!blob || blob.size >= file.size) return file;

    const base = file.name.replace(/\.[^.]*$/, "") || "payment-slip";
    const extension = blob.type === "image/png" ? "png" : "jpg";
    return new File([blob], `${base}.${extension}`, { type: blob.type });
  } finally {
    bitmap.close();
  }
}
