import { describe, expect, it } from "vitest";
import { parseUpdate, verifySecret } from "../src/lib/channels/telegram/webhook";
import { toTelegramHtml } from "../src/lib/channels/telegram/client";
import { buttonId } from "../src/lib/core/buttons";
import { CLARA, NOW, setup } from "./helpers";

const NOW_FN = () => NOW;
const chat = { id: 4915100000001, type: "private" };
const msg = (extra: object) => ({ update_id: 10, message: { message_id: 5, from: { id: chat.id, is_bot: false }, chat, date: 1765353600, ...extra } });

describe("secret", () => {
  it("accepts only the exact secret", () => {
    expect(verifySecret("s3cret", "s3cret")).toBe(true);
    expect(verifySecret("s3cret ", "s3cret")).toBe(false);
    expect(verifySecret("other", "s3cret")).toBe(false);
    expect(verifySecret(null, "s3cret")).toBe(false);
    expect(verifySecret("", "")).toBe(false);
  });
});

describe("parseUpdate", () => {
  it("parses text, photo (largest size), voice, document", () => {
    const text = parseUpdate(msg({ text: "We're out of toilet paper" }), NOW_FN).messages[0];
    expect(text).toMatchObject({ kind: "text", wamid: "tg.10", from: "4915100000001", text: "We're out of toilet paper" });

    const photo = parseUpdate(msg({ photo: [{ file_id: "small" }, { file_id: "large" }], caption: "invoice" }), NOW_FN).messages[0];
    expect(photo).toMatchObject({ kind: "image", mediaId: "large", mime: "image/jpeg", caption: "invoice" });

    expect(parseUpdate(msg({ voice: { file_id: "v1", mime_type: "audio/ogg" } }), NOW_FN).messages[0]).toMatchObject({ kind: "audio", mediaId: "v1", mime: "audio/ogg" });
    expect(parseUpdate(msg({ document: { file_id: "d1", mime_type: "application/pdf" } }), NOW_FN).messages[0]).toMatchObject({ kind: "document", mime: "application/pdf" });
    expect(parseUpdate(msg({ sticker: {} }), NOW_FN).messages[0]).toMatchObject({ kind: "unsupported" });
  });

  it("treats /start as a greeting", () => {
    expect(parseUpdate(msg({ text: "/start" }), NOW_FN).messages[0]).toMatchObject({ kind: "text", text: "Hi" });
    expect(parseUpdate(msg({ text: "/start@isa_bot" }), NOW_FN).messages[0]).toMatchObject({ text: "Hi" });
  });

  it("turns a button tap into a button event and a callback ref", () => {
    const id = buttonId("abcdef123456", "confirm");
    const r = parseUpdate({ update_id: 11, callback_query: { id: "cb1", from: { id: chat.id }, data: id, message: { message_id: 7, chat } } }, NOW_FN);
    expect(r.messages).toEqual([{ kind: "button", wamid: "tg.11", from: "4915100000001", buttonId: id, at: NOW.toISOString() }]);
    expect(r.callbacks).toEqual([{ id: "cb1", chatId: "4915100000001", messageId: 7 }]);
  });

  it("ignores groups, bots and junk", () => {
    expect(parseUpdate({ update_id: 1, message: { ...msg({ text: "hi" }).message, chat: { id: -100, type: "supergroup" } } }, NOW_FN).messages).toEqual([]);
    expect(parseUpdate(msg({ text: "hi", from: { id: 1, is_bot: true } }), NOW_FN).messages).toEqual([]);
    expect(parseUpdate({ nope: true }, NOW_FN).invalid).toBe(true);
  });

  it("keeps the button id short enough for Telegram (64 bytes)", () => {
    expect(Buffer.byteLength(buttonId(crypto.randomUUID(), "confirm"))).toBeLessThanOrEqual(64);
  });
});

describe("toTelegramHtml", () => {
  it("escapes HTML and converts *bold*", () => {
    expect(toTelegramHtml("*Invoice* <b>x</b> & Co")).toBe("<b>Invoice</b> &lt;b&gt;x&lt;/b&gt; &amp; Co");
  });
});

describe("telegram ids work with the unchanged allow-list", () => {
  it("a Telegram user id on the allow-list is recognised, a stranger is refused", async () => {
    const t = setup();
    t.deps.config = { allowedPhones: `${CLARA}:Clara` };
    const { intake } = await import("../src/lib/core/intake");
    await intake(t.text(CLARA, "Hi"), t.deps);
    expect(t.channel.to(CLARA).length).toBeGreaterThan(0);
    await intake(t.text("999", "Hi"), t.deps);
    expect(t.channel.to("999")).toHaveLength(1); // one refusal
  });
});
