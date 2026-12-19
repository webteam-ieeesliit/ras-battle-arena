/** Shared by every email provider. */
export type SendResult = { sent: true; id: string } | { sent: false; reason: string };

export type Message = {
  to: string;
  subject: string;
  html: string;
  text: string;
  /** Per team and type. Providers that support it use it to drop a repeat. */
  idempotencyKey: string;
};
