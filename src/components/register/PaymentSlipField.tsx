"use client";

import { useEffect, useRef, useState } from "react";
import {
  MAX_SLIP_BYTES,
  MAX_SLIP_PICK_BYTES,
  SLIP_MESSAGES,
  SLIP_TYPES,
} from "@/lib/validation/payment-slip-rules";
import { shrinkSlipImage } from "@/lib/validation/shrink-image";

/**
 * The payment slip picker, shared by the University registration form and the
 * replacement page (BA-19). Checks the choice, shrinks a large phone photo, puts
 * the smaller picture into the form, and previews it on a canvas. The server
 * still checks and re-saves whatever it receives.
 */
export default function PaymentSlipField({
  serverError,
  submission,
  notice,
  onBusyChange,
}: {
  /** The server's message about the slip, shown until another file is chosen. */
  serverError?: string;
  /** Changes with every submission, so a repeated server message shows again. */
  submission?: unknown;
  /** A message from the form, for example "wait for the photo to be prepared". */
  notice?: string | null;
  onBusyChange?: (busy: boolean) => void;
}) {
  const [slip, setSlip] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [hideServerError, setHideServerError] = useState(false);
  const turn = useRef(0);
  const preview = useRef<HTMLCanvasElement>(null);

  useEffect(() => setHideServerError(false), [submission]);
  useEffect(() => onBusyChange?.(busy), [busy, onBusyChange]);

  // The preview is painted onto a canvas, not shown through a URL, so no address
  // made from the chosen file ever reaches the page's markup.
  useEffect(() => {
    const canvas = preview.current;
    if (!slip || !canvas || typeof createImageBitmap !== "function") return;
    let cancelled = false;
    createImageBitmap(slip, { imageOrientation: "from-image" })
      .then((bitmap) => {
        const context = canvas.getContext("2d");
        if (!cancelled && context) {
          const scale = Math.min(1, 224 / bitmap.height, 448 / bitmap.width);
          canvas.width = Math.max(1, Math.round(bitmap.width * scale));
          canvas.height = Math.max(1, Math.round(bitmap.height * scale));
          context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        }
        bitmap.close();
      })
      .catch(() => {}); // no preview is fine; the server still checks the file
    return () => {
      cancelled = true;
    };
  }, [slip]);

  async function choose(input: HTMLInputElement) {
    const picked = input.files?.[0];
    const mine = ++turn.current; // a newer choice cancels this one
    setSlip(null);
    setBusy(false);
    setHideServerError(true);
    if (!picked) return setError(null);
    // The server checks again; this only saves a wasted upload.
    if (!(SLIP_TYPES as readonly string[]).includes(picked.type)) return setError(SLIP_MESSAGES.wrongType);
    if (picked.size === 0) return setError(SLIP_MESSAGES.empty);
    if (picked.size > MAX_SLIP_PICK_BYTES) return setError(SLIP_MESSAGES.tooLarge);
    setError(null);

    // Large phone photos are made smaller here so they fit the upload limit.
    setBusy(true);
    const file = await shrinkSlipImage(picked);
    if (mine !== turn.current) return;
    setBusy(false);
    if (file.size > MAX_SLIP_BYTES) return setError(SLIP_MESSAGES.tooLarge);
    if (file !== picked) {
      const files = new DataTransfer();
      files.items.add(file);
      input.files = files.files; // the form now sends the smaller picture
    }
    setSlip(file);
  }

  const message = error ?? notice ?? (hideServerError ? undefined : serverError);

  return (
    <div>
      <label htmlFor="payment-slip" className="mb-1.5 block text-sm font-semibold text-off-white">
        Payment slip photo
      </label>
      <input
        id="payment-slip"
        name="paymentSlip"
        type="file"
        required
        accept={SLIP_TYPES.join(",")}
        onChange={(event) => void choose(event.currentTarget)}
        aria-invalid={Boolean(message) || undefined}
        aria-describedby="payment-slip-help payment-slip-error"
        className="block w-full min-h-11 text-sm text-light-grey file:mr-4 file:min-h-11 file:cursor-pointer file:rounded-lg file:border-0 file:bg-white/10 file:px-4 file:font-semibold file:text-off-white hover:file:bg-white/20"
      />
      <p id="payment-slip-help" className="mt-1.5 text-xs text-light-grey">
        JPEG, PNG or WebP. Large photos are made smaller automatically. Make sure the amount, date and account are
        readable.
      </p>
      {busy && (
        <p role="status" className="mt-1 text-sm text-light-grey">
          Preparing your photo…
        </p>
      )}
      {message && (
        <p id="payment-slip-error" className="mt-1 text-sm text-orange">
          {message}
        </p>
      )}
      {slip && (
        <canvas
          ref={preview}
          role="img"
          aria-label="Preview of the chosen payment slip"
          className="mt-3 max-h-56 max-w-full rounded-lg border border-white/15"
        />
      )}
    </div>
  );
}
