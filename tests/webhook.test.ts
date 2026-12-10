import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { parseWebhook, verifySignature } from "../src/lib/channels/whatsapp/webhook";

const SECRET = "test-app-secret";
const sign = (body: string) => "sha256=" + createHmac("sha256", SECRET).update(body).digest("hex");

const payload = (value: object) =>
  JSON.stringify({ object: "whatsapp_business_account", entry: [{ id: "1", changes: [{ field: "messages", value }] }] });

describe("signature", () => {
  it("accepts the right signature and rejects others", () => {
    const body = payload({});
    expect(verifySignature(body, sign(body), SECRET)).toBe(true);
    expect(verifySignature(body + " ", sign(body), SECRET)).toBe(false);
    expect(verifySignature(body, null, SECRET)).toBe(false);
    expect(verifySignature(body, "sha256=abc", SECRET)).toBe(false);
    expect(verifySignature(body, sign(body).replace("sha256=", "sha1="), SECRET)).toBe(false);
  });
});

describe("parseWebhook", () => {
  const meta = { messaging_product: "whatsapp", metadata: { display_phone_number: "15550000000", phone_number_id: "PNID" } };

  it("parses text, image, audio, document and button replies", () => {
    const body = JSON.parse(
      payload({
        ...meta,
        messages: [
          { from: "4915100000001", id: "w1", timestamp: "1765353600", type: "text", text: { body: "Hallo" } },
          { from: "4915100000001", id: "w2", timestamp: "1765353600", type: "image", image: { id: "m1", mime_type: "image/jpeg", caption: "Rechnung" } },
          { from: "4915100000001", id: "w3", timestamp: "1765353600", type: "audio", audio: { id: "m2", mime_type: "audio/ogg; codecs=opus", voice: true } },
          { from: "4915100000001", id: "w4", timestamp: "1765353600", type: "document", document: { id: "m3", mime_type: "application/pdf" } },
          { from: "4915100000001", id: "w5", timestamp: "1765353600", type: "interactive", interactive: { type: "button_reply", button_reply: { id: "p:abcdef123456:confirm", title: "✅ Bestätigen" } } },
          { from: "4915100000001", id: "w6", timestamp: "1765353600", type: "sticker", sticker: { id: "s" } },
        ],
      }),
    );
    const { messages } = parseWebhook(body, "PNID");
    expect(messages.map((m) => m.kind)).toEqual(["text", "image", "audio", "document", "button", "unsupported"]);
    expect(messages[1]).toMatchObject({ mediaId: "m1", mime: "image/jpeg", caption: "Rechnung" });
    expect(messages[4]).toMatchObject({ buttonId: "p:abcdef123456:confirm" });
  });

  it("ignores events for another phone number id and returns statuses", () => {
    const other = JSON.parse(payload({ ...meta, metadata: { phone_number_id: "OTHER" }, messages: [{ from: "1", id: "x", type: "text", text: { body: "x" } }] }));
    expect(parseWebhook(other, "PNID").messages).toHaveLength(0);

    const st = JSON.parse(payload({ ...meta, statuses: [{ id: "w9", status: "failed", recipient_id: "4915100000001", errors: [{ code: 131047, title: "Re-engagement message" }] }] }));
    expect(parseWebhook(st, "PNID").statuses[0]).toMatchObject({ status: "failed", error: "131047 Re-engagement message" });
  });
});
