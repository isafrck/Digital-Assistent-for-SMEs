import type { Channel, ReplyButton } from "../channel";

// Telegram Bot API via plain fetch. No SDK. The bot token is part of every URL, so URLs and
// request bodies are never logged: errors carry the method name and Telegram's description only.

export type TelegramConfig = { botToken: string; maxMediaBytes: number };

type ApiResult<T> = { ok: true; result: T } | { ok: false; error_code?: number; description?: string };

const MIME_BY_EXT: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  pdf: "application/pdf",
  oga: "audio/ogg",
  ogg: "audio/ogg",
  opus: "audio/ogg",
  mp3: "audio/mpeg",
  m4a: "audio/mp4",
};

/** Isa writes WhatsApp-style *bold*. Telegram gets HTML: escape everything, then turn *x* into <b>x</b>. */
export function toTelegramHtml(text: string): string {
  const escaped = text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return escaped.replace(/\*([^*\n]+)\*/g, "<b>$1</b>");
}

export class TelegramChannel implements Channel {
  constructor(private cfg: TelegramConfig) {}

  private async call<T>(method: string, body: Record<string, unknown>): Promise<T> {
    const res = await fetch(`https://api.telegram.org/bot${this.cfg.botToken}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15_000),
    });
    const data = (await res.json().catch(() => ({ ok: false }))) as ApiResult<T>;
    if (!data.ok) {
      const e = new Error(`Telegram ${method} failed: HTTP ${res.status} ${data.error_code ?? ""} ${data.description?.slice(0, 160) ?? ""}`);
      console.error(`[telegram] ${e.message}` + (data.error_code === 403 ? " (the person has to press Start in the bot chat first, or blocked the bot)" : ""));
      throw e;
    }
    return data.result;
  }

  async sendText(to: string, text: string) {
    await this.call("sendMessage", { chat_id: to, text: toTelegramHtml(text.slice(0, 4096)), parse_mode: "HTML", link_preview_options: { is_disabled: true } });
    console.info(`[telegram] sent text to ...${to.slice(-4)}`);
  }

  async sendButtons(to: string, body: string, buttons: ReplyButton[]) {
    await this.call("sendMessage", {
      chat_id: to,
      text: toTelegramHtml(body.slice(0, 4096)),
      parse_mode: "HTML",
      link_preview_options: { is_disabled: true },
      // One button per row, main action first. callback_data max 64 bytes: "p:{id}:{action}" fits.
      reply_markup: { inline_keyboard: buttons.slice(0, 3).map((b) => [{ text: b.title.slice(0, 64), callback_data: b.id }]) },
    });
    console.info(`[telegram] sent buttons to ...${to.slice(-4)}`);
  }

  /** Stops the loading spinner on the tapped button. Best effort. */
  async answerCallback(callbackQueryId: string) {
    await this.call("answerCallbackQuery", { callback_query_id: callbackQueryId }).catch(() => {});
  }

  /** Removes the buttons from a tapped card so it cannot be tapped twice. Best effort. */
  async clearButtons(chatId: string, messageId: number) {
    await this.call("editMessageReplyMarkup", { chat_id: chatId, message_id: messageId, reply_markup: { inline_keyboard: [] } }).catch(() => {});
  }

  /** file_id -> file_path -> bytes. Bytes stay in memory only. */
  async downloadMedia(fileId: string) {
    const file = await this.call<{ file_path?: string; file_size?: number }>("getFile", { file_id: fileId });
    if (!file.file_path) throw new Error("Media lookup failed: no file_path");
    if (file.file_size && file.file_size > this.cfg.maxMediaBytes) throw new Error("Media too large");
    const res = await fetch(`https://api.telegram.org/file/bot${this.cfg.botToken}/${file.file_path}`, { signal: AbortSignal.timeout(30_000) });
    if (!res.ok) throw new Error(`Media download failed: HTTP ${res.status}`);
    const data = Buffer.from(await res.arrayBuffer());
    const ext = file.file_path.split(".").pop()?.toLowerCase() ?? "";
    return { data, mime: MIME_BY_EXT[ext] ?? "application/octet-stream" };
  }
}
