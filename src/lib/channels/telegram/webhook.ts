import { timingSafeEqual } from "node:crypto";
import { z } from "zod";
import type { Inbound } from "../../core/types";

/**
 * Telegram sends the secret you gave setWebhook in the X-Telegram-Bot-Api-Secret-Token header.
 * Constant-time compare. An empty configured secret never matches.
 */
export function verifySecret(header: string | null, secret: string): boolean {
  if (!header || !secret) return false;
  const a = Buffer.from(header);
  const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

// Only the parts of Telegram's Update we use. Unknown fields are ignored.
const Chat = z.object({ id: z.number(), type: z.string() });
const File = z.object({ file_id: z.string(), mime_type: z.string().optional() });
const Message = z.object({
  message_id: z.number(),
  from: z.object({ id: z.number(), is_bot: z.boolean().optional() }).optional(),
  chat: Chat,
  date: z.number(),
  text: z.string().optional(),
  caption: z.string().optional(),
  photo: z.array(File).optional(),
  voice: File.optional(),
  audio: File.optional(),
  document: File.optional(),
});
const Update = z.object({
  update_id: z.number(),
  message: Message.optional(),
  callback_query: z
    .object({
      id: z.string(),
      from: z.object({ id: z.number() }),
      data: z.string().optional(),
      message: z.object({ message_id: z.number(), chat: Chat }).optional(),
    })
    .optional(),
});

/** A tapped inline button: the route answers it and removes the buttons from the card. */
export type CallbackRef = { id: string; chatId: string; messageId: number };
export type ParsedUpdate = { messages: Inbound[]; callbacks: CallbackRef[]; invalid?: boolean };

const iso = (unixSeconds: number) => new Date(unixSeconds * 1000).toISOString();

/**
 * Telegram Update -> channel-neutral Inbound. The sender id is the private chat id (a plain number),
 * so the allow-list works unchanged: ALLOWED_PHONES="123456789:Clara". Groups and channels are ignored.
 */
export function parseUpdate(body: unknown, now: () => Date = () => new Date()): ParsedUpdate {
  const parsed = Update.safeParse(body);
  if (!parsed.success) return { messages: [], callbacks: [], invalid: true };
  const u = parsed.data;
  const wamid = `tg.${u.update_id}`; // dedupe key: Telegram repeats an update until we answer 200

  if (u.callback_query) {
    const q = u.callback_query;
    if (!q.data || q.message?.chat.type !== "private") return { messages: [], callbacks: [] };
    const from = String(q.from.id);
    return {
      messages: [{ kind: "button", wamid, from, buttonId: q.data, at: now().toISOString() }],
      callbacks: [{ id: q.id, chatId: String(q.message.chat.id), messageId: q.message.message_id }],
    };
  }

  const m = u.message;
  if (!m || m.chat.type !== "private" || m.from?.is_bot) return { messages: [], callbacks: [] };
  const base = { wamid, from: String(m.chat.id), at: iso(m.date) };

  if (m.text !== undefined) {
    // "/start" is the first thing anyone sends to a bot; treat it as a greeting.
    const text = /^\/start(@\w+)?(\s|$)/i.test(m.text) ? "Hi" : m.text;
    return { messages: [{ ...base, kind: "text", text }], callbacks: [] };
  }
  if (m.photo?.length) {
    const biggest = m.photo[m.photo.length - 1]; // sizes are listed small to large
    return { messages: [{ ...base, kind: "image", mediaId: biggest.file_id, mime: "image/jpeg", caption: m.caption }], callbacks: [] };
  }
  const voice = m.voice ?? m.audio;
  if (voice) return { messages: [{ ...base, kind: "audio", mediaId: voice.file_id, mime: voice.mime_type ?? "audio/ogg", caption: m.caption }], callbacks: [] };
  if (m.document) {
    return { messages: [{ ...base, kind: "document", mediaId: m.document.file_id, mime: m.document.mime_type ?? "application/octet-stream", caption: m.caption }], callbacks: [] };
  }
  return { messages: [{ ...base, kind: "unsupported", rawType: "other" }], callbacks: [] };
}
