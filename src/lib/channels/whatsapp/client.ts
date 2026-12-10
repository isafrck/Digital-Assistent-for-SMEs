import type { Channel, ReplyButton } from "../channel";

// WhatsApp Business Cloud API via plain fetch against the Graph API. No SDK.

export type WhatsAppConfig = { accessToken: string; phoneNumberId: string; graphVersion: string; maxMediaBytes: number };

export class WhatsAppChannel implements Channel {
  constructor(private cfg: WhatsAppConfig) {}

  private get base() {
    return `https://graph.facebook.com/${this.cfg.graphVersion}`;
  }

  private async post(body: Record<string, unknown>) {
    const res = await fetch(`${this.base}/${this.cfg.phoneNumberId}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${this.cfg.accessToken}`, "Content-Type": "application/json" },
      body: JSON.stringify({ messaging_product: "whatsapp", ...body }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) {
      // Graph error code/message only; never the token or the message body.
      const err = (await res.json().catch(() => ({}))) as { error?: { code?: number; message?: string } };
      const e = new Error(`WhatsApp send failed: HTTP ${res.status} ${err.error?.code ?? ""} ${err.error?.message?.slice(0, 160) ?? ""}`);
      console.error(`[whatsapp] ${e.message}` + (err.error?.code === 131030 ? " (add this phone as a test recipient in Meta API Setup)" : ""));
      throw e;
    }
    console.info(`[whatsapp] sent ${String(body.type)} to ...${String(body.to).slice(-4)}`);
  }

  async sendText(to: string, text: string) {
    await this.post({ recipient_type: "individual", to, type: "text", text: { body: text.slice(0, 4096), preview_url: false } });
  }

  async sendButtons(to: string, body: string, buttons: ReplyButton[]) {
    await this.post({
      recipient_type: "individual",
      to,
      type: "interactive",
      interactive: {
        type: "button",
        body: { text: body.slice(0, 1024) },
        action: { buttons: buttons.slice(0, 3).map((b) => ({ type: "reply", reply: { id: b.id, title: b.title.slice(0, 20) } })) },
      },
    });
  }

  async markRead(wamid: string) {
    await this.post({ status: "read", message_id: wamid });
  }

  /** Two steps: media id -> short-lived URL -> bytes (needs the token). Bytes stay in memory only. */
  async downloadMedia(mediaId: string) {
    const auth = { Authorization: `Bearer ${this.cfg.accessToken}` };
    const metaRes = await fetch(`${this.base}/${encodeURIComponent(mediaId)}`, { headers: auth, signal: AbortSignal.timeout(15_000) });
    if (!metaRes.ok) throw new Error(`Media lookup failed: HTTP ${metaRes.status}`);
    const meta = (await metaRes.json()) as { url: string; mime_type?: string; file_size?: number };
    if (meta.file_size && meta.file_size > this.cfg.maxMediaBytes) throw new Error("Media too large");
    const fileRes = await fetch(meta.url, { headers: auth, signal: AbortSignal.timeout(30_000) });
    if (!fileRes.ok) throw new Error(`Media download failed: HTTP ${fileRes.status}`);
    const data = Buffer.from(await fileRes.arrayBuffer());
    return { data, mime: (meta.mime_type ?? "application/octet-stream").split(";")[0].trim() };
  }
}
