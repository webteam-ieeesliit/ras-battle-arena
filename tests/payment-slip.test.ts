import { createHash, randomBytes } from "node:crypto";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import {
  detectSlipType,
  MAX_SLIP_BYTES,
  readPaymentSlip,
  SLIP_MESSAGES,
} from "../src/lib/validation/payment-slip";

// A plain 3-channel picture. Real pictures are needed now, because every upload is decoded.
const blank = (width: number, height: number) =>
  sharp({ create: { width, height, channels: 3, background: { r: 200, g: 120, b: 40 } } });
const png = (width = 40, height = 30) => blank(width, height).png().toBuffer();
const jpeg = (width = 40, height = 30) => blank(width, height).jpeg().toBuffer();
const webp = (width = 40, height = 30) => blank(width, height).webp().toBuffer();

// Header bytes only, to test the type check on its own.
const pngHeader = () => Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(32, 7)]);
const jpegHeader = () => Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(32, 7)]);
const webpHeader = () =>
  Buffer.concat([Buffer.from("RIFF"), Buffer.from([0x24, 0, 0, 0]), Buffer.from("WEBPVP8 "), Buffer.alloc(24, 7)]);

const file = (bytes: Buffer | string, name: string, type: string) =>
  new File([typeof bytes === "string" ? bytes : new Uint8Array(bytes)], name, { type });

describe("payment slip type detection", () => {
  it("accepts JPEG, PNG and WebP by their first bytes", () => {
    expect(detectSlipType(jpegHeader())).toBe("image/jpeg");
    expect(detectSlipType(pngHeader())).toBe("image/png");
    expect(detectSlipType(webpHeader())).toBe("image/webp");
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
  it("accepts a real picture and returns its type, size and the SHA-256 of what is stored", async () => {
    const result = await readPaymentSlip(file(await png(), "slip.png", "image/png"));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.slip.mimeType).toBe("image/png");
    expect(result.slip.sizeBytes).toBe(result.slip.bytes.length);
    expect(result.slip.sha256).toBe(createHash("sha256").update(result.slip.bytes).digest("hex"));
    expect((await sharp(result.slip.bytes).metadata()).format).toBe("png");
  });

  it("trusts the file's bytes, not its name or the type the browser reports", async () => {
    const asJpeg = await readPaymentSlip(file(await png(), "photo.jpg", "image/jpeg"));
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

  it("accepts a file exactly at the limit and refuses one byte over, before decoding it", async () => {
    const picture = await jpeg();
    const atLimit = Buffer.concat([picture, Buffer.alloc(MAX_SLIP_BYTES - picture.length)]);
    expect((await readPaymentSlip(file(atLimit, "a.jpg", "image/jpeg"))).ok).toBe(true);
    const over = Buffer.concat([atLimit, Buffer.alloc(1)]);
    expect(await readPaymentSlip(file(over, "a.jpg", "image/jpeg"))).toEqual({
      ok: false,
      message: SLIP_MESSAGES.tooLarge,
    });
  });

  it("gives the same hash for the same picture and a different one otherwise", async () => {
    const a = await readPaymentSlip(file(await png(), "a.png", "image/png"));
    const b = await readPaymentSlip(file(await png(), "other-name.png", "image/png"));
    const c = await readPaymentSlip(file(await jpeg(), "c.jpg", "image/jpeg"));
    if (!a.ok || !b.ok || !c.ok) throw new Error("expected valid slips");
    expect(a.slip.sha256).toBe(b.slip.sha256);
    expect(a.slip.sha256).not.toBe(c.slip.sha256);
  });
});

describe("re-saving the picture", () => {
  it("refuses a file with a picture header but no picture in it", async () => {
    for (const [bytes, type] of [
      [pngHeader(), "image/png"],
      [jpegHeader(), "image/jpeg"],
      [webpHeader(), "image/webp"],
    ] as const) {
      expect(await readPaymentSlip(file(bytes, "slip", type))).toEqual({ ok: false, message: SLIP_MESSAGES.unreadable });
    }
  });

  it("drops anything hidden after the picture", async () => {
    const marker = "EVIL_PAYLOAD_" + randomBytes(6).toString("hex");
    const hidden = Buffer.concat([await jpeg(), Buffer.from(`<?php ${marker} ?>`)]);
    const result = await readPaymentSlip(file(hidden, "slip.jpg", "image/jpeg"));
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.slip.bytes.includes(marker)).toBe(false);
  });

  it("removes GPS position and camera details", async () => {
    const withMetadata = await blank(60, 40)
      .jpeg()
      .withExif({ IFD0: { Copyright: "SECRET-OWNER", ImageDescription: "SECRET-PLACE" } })
      .toBuffer();
    expect((await sharp(withMetadata).metadata()).exif).toBeDefined();

    const result = await readPaymentSlip(file(withMetadata, "slip.jpg", "image/jpeg"));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect((await sharp(result.slip.bytes).metadata()).exif).toBeUndefined();
    expect(result.slip.bytes.includes("SECRET-")).toBe(false);
  });

  it("turns a sideways phone photo upright", async () => {
    // Stored as 80 x 40 with the tag "rotate 90 degrees", so it should be shown 40 x 80.
    const sideways = await blank(80, 40).jpeg().withMetadata({ orientation: 6 }).toBuffer();
    const result = await readPaymentSlip(file(sideways, "slip.jpg", "image/jpeg"));
    if (!result.ok) throw new Error("expected a valid slip");
    const info = await sharp(result.slip.bytes).metadata();
    expect([info.width, info.height]).toEqual([40, 80]);
    expect(info.orientation).toBeUndefined();
  });

  it("makes a large picture smaller, and never enlarges a small one", async () => {
    const big = await readPaymentSlip(file(await jpeg(3000, 1500), "big.jpg", "image/jpeg"));
    const small = await readPaymentSlip(file(await jpeg(300, 200), "small.jpg", "image/jpeg"));
    if (!big.ok || !small.ok) throw new Error("expected valid slips");
    const bigInfo = await sharp(big.slip.bytes).metadata();
    const smallInfo = await sharp(small.slip.bytes).metadata();
    expect([bigInfo.width, bigInfo.height]).toEqual([2000, 1000]);
    expect([smallInfo.width, smallInfo.height]).toEqual([300, 200]);
  });

  it("keeps each format, and stores a photo saved as PNG as a JPEG", async () => {
    const asWebp = await readPaymentSlip(file(await webp(), "a.webp", "image/webp"));
    expect(asWebp.ok && asWebp.slip.mimeType).toBe("image/webp");

    // Random noise cannot be compressed, so as a PNG it is far too big: it behaves like a photo.
    const noisyPng = await sharp(randomBytes(1000 * 1000 * 3), { raw: { width: 1000, height: 1000, channels: 3 } })
      .png()
      .toBuffer();
    expect(noisyPng.length).toBeGreaterThan(MAX_SLIP_BYTES / 3);
    const photo = await readPaymentSlip(file(noisyPng, "photo.png", "image/png"));
    if (!photo.ok) throw new Error("expected a valid slip");
    expect(photo.slip.mimeType).toBe("image/jpeg");
    expect(photo.slip.bytes.length).toBeLessThan(noisyPng.length);
  });

  it("refuses a picture with an absurd number of pixels before decoding it", async () => {
    // 49 million pixels of a single colour is a tiny file that would need ~150 MB to open.
    const bomb = await blank(7000, 7000).png().toBuffer();
    expect(bomb.length).toBeLessThan(MAX_SLIP_BYTES);
    expect(await readPaymentSlip(file(bomb, "bomb.png", "image/png"))).toEqual({
      ok: false,
      message: SLIP_MESSAGES.unreadable,
    });
  });
});
