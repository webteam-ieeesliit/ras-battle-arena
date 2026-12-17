import { createHash } from "node:crypto";

/**
 * Payment slip checks (BA-18). SERVER CODE ONLY.
 *
 * Nothing the browser says about the file is trusted: not its name, not its
 * declared type. The type is read from the file's own first bytes, and only
 * three picture formats are accepted. PDFs, SVG and everything else are refused,
 * since they can carry scripts.
 */

import {
  MAX_SLIP_BYTES,
  SLIP_MESSAGES,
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

/** Checks the uploaded form value. The size is tested before the file is read. */
export async function readPaymentSlip(value: FormDataEntryValue | null): Promise<SlipResult> {
  if (!(value instanceof File) || value.size === 0) {
    return { ok: false, message: value instanceof File ? SLIP_MESSAGES.empty : SLIP_MESSAGES.missing };
  }
  if (value.size > MAX_SLIP_BYTES) return { ok: false, message: SLIP_MESSAGES.tooLarge };

  const bytes = Buffer.from(await value.arrayBuffer());
  // The reported size can differ from what arrived, so measure the real thing.
  if (bytes.length === 0) return { ok: false, message: SLIP_MESSAGES.empty };
  if (bytes.length > MAX_SLIP_BYTES) return { ok: false, message: SLIP_MESSAGES.tooLarge };

  const mimeType = detectSlipType(bytes);
  if (!mimeType) return { ok: false, message: SLIP_MESSAGES.wrongType };

  return {
    ok: true,
    slip: {
      bytes,
      mimeType,
      sizeBytes: bytes.length,
      sha256: createHash("sha256").update(bytes).digest("hex"),
    },
  };
}
