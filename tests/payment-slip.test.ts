import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  detectSlipType,
  MAX_SLIP_BYTES,
  readPaymentSlip,
  SLIP_MESSAGES,
} from "../src/lib/validation/payment-slip";

const png = () => Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(32, 7)]);
const jpeg = () => Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(32, 7)]);
const webp = () =>
  Buffer.concat([Buffer.from("RIFF"), Buffer.from([0x24, 0, 0, 0]), Buffer.from("WEBPVP8 "), Buffer.alloc(24, 7)]);

const file = (bytes: Buffer | string, name: string, type: string) =>
  new File([typeof bytes === "string" ? bytes : new Uint8Array(bytes)], name, { type });

describe("payment slip type detection", () => {
  it("accepts JPEG, PNG and WebP by their first bytes", () => {
    expect(detectSlipType(jpeg())).toBe("image/jpeg");
    expect(detectSlipType(png())).toBe("image/png");
    expect(detectSlipType(webp())).toBe("image/webp");
  });

  it.each([
    ["a Windows program", Buffer.from("MZ\x90\x00\x03\x00\x00\x00", "binary")],
    ["an SVG with a script", Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>')],
    ["a PDF", Buffer.from("%PDF-1.7\n")],
    ["an HTML page", Buffer.from("<html><body>hi</body></html>")],
    ["a GIF", Buffer.from("GIF89a")],
    ["a WAV file (RIFF but not WebP)", Buffer.concat([Buffer.from("RIFF"), Buffer.alloc(4), Buffer.from("WAVEfmt ")])],
    ["nothing", Buffer.alloc(0)],
    ["too few bytes", Buffer.from([0xff, 0xd8])],
  ])("refuses %s", (_name, bytes) => {
    expect(detectSlipType(bytes)).toBeNull();
  });
});

describe("reading the uploaded payment slip", () => {
  it("accepts a real picture and returns its type, size and SHA-256", async () => {
    const bytes = png();
    const result = await readPaymentSlip(file(bytes, "slip.png", "image/png"));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.slip.mimeType).toBe("image/png");
    expect(result.slip.sizeBytes).toBe(bytes.length);
    expect(result.slip.sha256).toBe(createHash("sha256").update(bytes).digest("hex"));
    expect(result.slip.bytes.equals(bytes)).toBe(true);
  });

  it("trusts the file's bytes, not its name or the type the browser reports", async () => {
    const asJpeg = await readPaymentSlip(file(png(), "photo.jpg", "image/jpeg"));
    expect(asJpeg.ok && asJpeg.slip.mimeType).toBe("image/png");

    const program = Buffer.from("MZ\x90\x00\x03\x00\x00\x00 not a picture", "binary");
    const disguised = await readPaymentSlip(file(program, "slip.jpg", "image/jpeg"));
    expect(disguised).toEqual({ ok: false, message: SLIP_MESSAGES.wrongType });
  });

  it("refuses an SVG even when it claims to be a PNG", async () => {
    const svg = '<svg xmlns="http://www.w3.org/2000/svg"><script>1</script></svg>';
    expect(await readPaymentSlip(file(svg, "slip.png", "image/png"))).toEqual({
      ok: false,
      message: SLIP_MESSAGES.wrongType,
    });
  });

  it("refuses a missing field, a text value and an empty file", async () => {
    expect(await readPaymentSlip(null)).toEqual({ ok: false, message: SLIP_MESSAGES.missing });
    expect(await readPaymentSlip("slip.png")).toEqual({ ok: false, message: SLIP_MESSAGES.missing });
    expect(await readPaymentSlip(file(Buffer.alloc(0), "slip.png", "image/png"))).toEqual({
      ok: false,
      message: SLIP_MESSAGES.empty,
    });
  });

  it("accepts a file exactly at the limit and refuses one byte over", async () => {
    const atLimit = Buffer.concat([png(), Buffer.alloc(MAX_SLIP_BYTES - png().length)]);
    expect((await readPaymentSlip(file(atLimit, "a.png", "image/png"))).ok).toBe(true);
    const over = Buffer.concat([atLimit, Buffer.alloc(1)]);
    expect(await readPaymentSlip(file(over, "a.png", "image/png"))).toEqual({
      ok: false,
      message: SLIP_MESSAGES.tooLarge,
    });
  });

  it("gives the same hash for the same picture and a different one otherwise", async () => {
    const a = await readPaymentSlip(file(png(), "a.png", "image/png"));
    const b = await readPaymentSlip(file(png(), "other-name.png", "image/png"));
    const c = await readPaymentSlip(file(jpeg(), "c.jpg", "image/jpeg"));
    if (!a.ok || !b.ok || !c.ok) throw new Error("expected valid slips");
    expect(a.slip.sha256).toBe(b.slip.sha256);
    expect(a.slip.sha256).not.toBe(c.slip.sha256);
  });
});
