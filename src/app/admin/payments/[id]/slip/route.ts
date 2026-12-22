import { PAYMENT_ROLES, requireAdmin } from "@/lib/auth/middleware";
import { auditSlipView, getSlipImage } from "@/lib/db/payments";
import { slipIdSchema } from "../../validation";

/**
 * Opens one payment slip for finance. There is no stored link and no public address:
 * every request is checked for a signed-in finance or owner account, so a link that
 * is copied or shared opens nothing for anyone else. Each view is written to the audit log.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  let session;
  try {
    session = await requireAdmin(PAYMENT_ROLES);
  } catch {
    // The same answer as a slip that does not exist, so nothing is revealed.
    return new Response("Not found", { status: 404 });
  }

  const id = slipIdSchema.safeParse((await params).id);
  if (!id.success) return new Response("Not found", { status: 404 });

  const slip = await getSlipImage(id.data);
  if (!slip) return new Response("Not found", { status: 404 });

  await auditSlipView(session.email, id.data, slip.team_id);

  return new Response(new Uint8Array(slip.image), {
    headers: {
      // The type was decided from the file's own bytes when it was saved.
      "Content-Type": slip.mime_type,
      "Content-Disposition": 'inline; filename="payment-slip"',
      "Content-Length": String(slip.image.length),
      // Never stored by a browser cache, a proxy or a CDN. (The site-wide headers in
      // next.config.js and src/middleware.ts also apply to this route, and win where both set one.)
      "Cache-Control": "private, no-store, max-age=0",
      "X-Content-Type-Options": "nosniff",
      // Where the site-wide policy does not already apply: it may not run or load anything.
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "Cross-Origin-Resource-Policy": "same-origin",
      "X-Robots-Tag": "noindex",
    },
  });
}
