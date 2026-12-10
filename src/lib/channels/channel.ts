export type ReplyButton = { id: string; title: string }; // WhatsApp: max 3 buttons, title max 20 chars

/** What core needs from a messaging channel (WhatsApp Cloud API, or the fake channel). */
export interface Channel {
  sendText(to: string, text: string): Promise<void>;
  sendButtons(to: string, body: string, buttons: ReplyButton[]): Promise<void>; // max 3
  /** Download media into memory. Never written to disk. */
  downloadMedia(mediaId: string): Promise<{ data: Buffer; mime: string }>;
  markRead?(wamid: string): Promise<void>;
}
