import type { Channel, ReplyButton } from "./channel";

export type SentMessage =
  | { to: string; type: "text"; text: string; at: string }
  | { to: string; type: "buttons"; body: string; buttons: ReplyButton[]; at: string };

/** Records sent messages instead of calling WhatsApp. Used by tests and by the local simulator. */
export class FakeChannel implements Channel {
  sent: SentMessage[] = [];
  private media = new Map<string, { data: Buffer; mime: string }>();

  async sendText(to: string, text: string) {
    this.sent.push({ to, type: "text", text, at: new Date().toISOString() });
  }
  async sendButtons(to: string, body: string, buttons: ReplyButton[]) {
    if (buttons.length > 3 || buttons.some((b) => b.title.length > 20) || body.length > 1024) {
      throw new Error("WhatsApp limits exceeded (max 3 buttons, titles <= 20 chars, body <= 1024 chars)");
    }
    this.sent.push({ to, type: "buttons", body, buttons, at: new Date().toISOString() });
  }
  /** Simulate Meta hosting an uploaded file. downloadMedia hands it out once, then forgets it. */
  putMedia(id: string, data: Buffer, mime: string) {
    this.media.set(id, { data, mime });
  }
  async downloadMedia(mediaId: string) {
    const m = this.media.get(mediaId);
    if (!m) throw new Error("media not found");
    this.media.delete(mediaId);
    return m;
  }
  to(phone: string) {
    return this.sent.filter((m) => m.to === phone);
  }
}
