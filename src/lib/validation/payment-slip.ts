import { createHash } from "node:crypto";
import sharp from "sharp";

/**
 * Payment slip checks (BA-18). SERVER CODE ONLY.
 *
 * Nothing the browser says about the file is trusted: not its name, not its
 * declared type. The type is read from the file's own first bytes, and only
 * three picture formats are accepted. PDFs, SVG and everything else are refused,
 * since they can carry scripts.
 *
 * Then the picture is decoded and saved again as a brand-new file. What is stored
 * is never the uploaded file: anything hidden in it (data appended after the
 * picture, comments, GPS position, camera details) does not survive, and a
 * picture that cannot be decoded is refused.
 */

import {
  MAX_SLIP_BYTES,
  SLIP_MAX_SIDE,
  SLIP_MESSAGES,
  SLIP_QUALITY,
  type SlipType,
} from "./payment-slip-rules";

export { MAX_SLIP_BYTES, SLIP_MESSAGES, SLIP_TYPES, type SlipType } from "./payment-slip-rules";

export type PaymentSlip = {
  bytes: Buffer;
  mimeType: SlipType;
  sizeBytes: number;
  sha256: string;
};

export type SlipResult = { ok: true; slip: PaymentSlip } | { ok: false; message: string };

/** Refuses a picture with more pixels than this before decoding it (a "decompression bomb"). */
const MAX_INPUT_PIXELS = 40_000_000;
/** A PNG larger than this is a photo saved as PNG, so it is stored as JPEG instead. */
const MAX_PNG_BYTES = 1_500_000;

const startsWith = (bytes: Uint8Array, signature: number[], offset = 0) =>
  bytes.length >= offset + signature.length && signature.every((byte, i) => bytes[offset + i] === byte);

/** The picture type by its signature, or null when it is not one we accept. */
export function detectSlipType(bytes: Uint8Array): SlipType | null {
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  // "RIFF" ...size... "WEBP"
  if (startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) && startsWith(bytes, [0x57, 0x45, 0x42, 0x50], 8)) {
    return "image/webp";
  }
  return null;
}

/**
 * Decodes the picture and writes a fresh one: turned upright, no metadata,
 * the first frame only, at most SLIP_MAX_SIDE on the long side (never enlarged).
 * Returns null when the bytes are not a decodable picture.
 */
export async function resaveSlipImage(
  bytes: Uint8Array,
  type: SlipType
): Promise<{ bytes: Buffer; mimeType: SlipType } | null> {
  try {
    const base = () =>
      sharp(bytes, { limitInputPixels: MAX_INPUT_PIXELS, failOn: "error" })
        .rotate() // applies the camera's orientation, then the tag is dropped with all other metadata
        .resize({ width: SLIP_MAX_SIDE, height: SLIP_MAX_SIDE, fit: "inside", withoutEnlargement: true });

    if (type === "image/png") {
      // Lossless, so the text in a bank-app screenshot stays crisp.
      const png = await base().png({ compressionLevel: 9 }).toBuffer();
      if (png.length <= MAX_PNG_BYTES) return { bytes: png, mimeType: "image/png" };
      const jpeg = await base().flatten({ background: "#ffffff" }).jpeg({ quality: SLIP_QUALITY, mozjpeg: true }).toBuffer();
      return { bytes: jpeg, mimeType: "image/jpeg" };
    }
    if (type === "image/webp") {
      return { bytes: await base().webp({ quality: SLIP_QUALITY }).toBuffer(), mimeType: "image/webp" };
    }
    return { bytes: await base().jpeg({ quality: SLIP_QUALITY, mozjpeg: true }).toBuffer(), mimeType: "image/jpeg" };
  } catch {
    return null;
  }
}

/** Checks the uploaded form value. The size is tested before the file is read. */
export async function readPaymentSlip(value: FormDataEntryValue | null): Promise<SlipResult> {
  if (!(value instanceof File) || value.size === 0) {
    return { ok: false, message: value instanceof File ? SLIP_MESSAGES.empty : SLIP_MESSAGES.missing };
  }
  if (value.size > MAX_SLIP_BYTES) return { ok: false, message: SLIP_MESSAGES.tooLarge };

  const upload = Buffer.from(await value.arrayBuffer());
  // The reported size can differ from what arrived, so measure the real thing.
  if (upload.length === 0) return { ok: false, message: SLIP_MESSAGES.empty };
  if (upload.length > MAX_SLIP_BYTES) return { ok: false, message: SLIP_MESSAGES.tooLarge };

  const type = detectSlipType(upload);
  if (!type) return { ok: false, message: SLIP_MESSAGES.wrongType };

  const saved = await resaveSlipImage(upload, type);
  if (!saved) return { ok: false, message: SLIP_MESSAGES.unreadable };
  if (saved.bytes.length > MAX_SLIP_BYTES) return { ok: false, message: SLIP_MESSAGES.tooLarge };

  return {
    ok: true,
    slip: {
      bytes: saved.bytes,
      mimeType: saved.mimeType,
      sizeBytes: saved.bytes.length,
      // Of the stored picture, so the same slip photographed once gives the same hash.
      sha256: createHash("sha256").update(saved.bytes).digest("hex"),
    },
  };
}
