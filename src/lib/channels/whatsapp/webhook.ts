import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import type { Inbound } from "../../core/types";

/** X-Hub-Signature-256 = "sha256=" + hex(HMAC-SHA256(raw body, app secret)). Constant-time compare. */
export function verifySignature(rawBody: string, header: string | null, appSecret: string): boolean {
  if (!header?.startsWith("sha256=")) return false;
  const hex = header.slice(7);
  if (!/^[0-9a-f]{64}$/i.test(hex)) return false;
  const expected = createHmac("sha256", appSecret).update(rawBody, "utf8").digest();
  return timingSafeEqual(Buffer.from(hex, "hex"), expected);
}

// Only the parts of Meta's payload we use. Unknown fields are ignored.
const Media = z.object({ id: z.string(), mime_type: z.string().default("application/octet-stream"), caption: z.string().optional() });
const Message = z.object({
  id: z.string(),
  from: z.string(),
  timestamp: z.string().optional(),
  type: z.string(),
  text: z.object({ body: z.string() }).optional(),
  image: Media.optional(),
  audio: Media.optional(),
  document: Media.optional(),
  interactive: z.object({ type: z.string(), button_reply: z.object({ id: z.string(), title: z.string().optional() }).optional() }).optional(),
  button: z.object({ payload: z.string(), text: z.string().optional() }).optional(),
});
const Status = z.object({
  id: z.string(),
  status: z.string(),
  recipient_id: z.string().optional(),
  errors: z.array(z.object({ code: z.number().optional(), title: z.string().optional() })).optional(),
});
const Payload = z.object({
  object: z.string(),
  entry: z.array(
    z.object({
      changes: z.array(
        z.object({
          value: z.object({
            metadata: z.object({ phone_number_id: z.string() }).optional(),
            messages: z.array(Message).optional(),
            statuses: z.array(Status).optional(),
          }),
        }),
      ),
    }),
  ),
});

export type StatusUpdate = { wamid: string; status: string; recipient: string; error?: string };

const digits = (p: string) => p.replace(/[^\d]/g, "");

/** Webhook body -> channel-neutral Inbound[] + delivery statuses. Events for another phone_number_id are dropped. */
export type ParsedWebhook = { messages: Inbound[]; statuses: StatusUpdate[]; invalid?: boolean; otherNumberIds: string[] };

export function parseWebhook(body: unknown, ourPhoneNumberId: string): ParsedWebhook {
  const parsed = Payload.safeParse(body);
  if (!parsed.success || parsed.data.object !== "whatsapp_business_account") return { messages: [], statuses: [], invalid: true, otherNumberIds: [] };
  const otherNumberIds: string[] = [];

  const messages: Inbound[] = [];
  const statuses: StatusUpdate[] = [];
  for (const entry of parsed.data.entry) {
    for (const { value: v } of entry.changes) {
      if (!v.metadata || v.metadata.phone_number_id !== ourPhoneNumberId) {
        otherNumberIds.push(v.metadata?.phone_number_id ?? "none");
        continue;
      }
      for (const s of v.statuses ?? []) {
        statuses.push({
          wamid: s.id,
          status: s.status,
          recipient: digits(s.recipient_id ?? ""),
          error: s.errors?.map((e) => `${e.code ?? ""} ${e.title ?? ""}`.trim()).join("; "),
        });
      }
      for (const m of v.messages ?? []) {
        const base = { wamid: m.id, from: digits(m.from), at: new Date(Number(m.timestamp ?? Date.now() / 1000) * 1000).toISOString() };
        const media = m.type === "image" ? m.image : m.type === "audio" ? m.audio : m.type === "document" ? m.document : undefined;
        if (m.type === "text" && m.text) messages.push({ ...base, kind: "text", text: m.text.body });
        else if (media && (m.type === "image" || m.type === "audio" || m.type === "document"))
          messages.push({ ...base, kind: m.type, mediaId: media.id, mime: media.mime_type, caption: media.caption });
        else if (m.type === "interactive" && m.interactive?.button_reply) messages.push({ ...base, kind: "button", buttonId: m.interactive.button_reply.id });
        else if (m.type === "button" && m.button) messages.push({ ...base, kind: "button", buttonId: m.button.payload });
        else messages.push({ ...base, kind: "unsupported", rawType: m.type });
      }
    }
  }
  return { messages, statuses, otherNumberIds };
}
