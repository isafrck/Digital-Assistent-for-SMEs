import { FakeChannel } from "../src/lib/channels/fake";
import { MemoryRepository } from "../src/lib/data/memory";
import { MockAi } from "../src/lib/ai/claude";
import type { CoreDeps } from "../src/lib/core/deps";
import type { Inbound, Scheduler } from "../src/lib/core/types";

export const CLARA = "4915100000001";
export const LENA = "4915100000002";
export const TOM = "4915100000003";
export const STRANGER = "4917699999999";

// Thu 10 Dec 2026, 09:00 Berlin
export const NOW = new Date("2026-12-10T08:00:00Z");

export class ManualScheduler implements Scheduler {
  jobs: { when: Date; id: string; job: () => Promise<void> }[] = [];
  at(when: Date, id: string, job: () => Promise<void>) {
    this.jobs.push({ when, id, job });
  }
}

export function setup(lang: "en" | "de" = "en") {
  const repo = new MemoryRepository();
  const channel = new FakeChannel();
  const scheduler = new ManualScheduler();
  const deps: CoreDeps = { repo, channel, ai: new MockAi("Europe/Berlin", lang), scheduler, now: () => NOW };
  let n = 0;
  const id = () => `wamid.${++n}`;
  const at = NOW.toISOString();
  return {
    repo,
    channel,
    scheduler,
    deps,
    text: (from: string, text: string): Inbound => ({ kind: "text", wamid: id(), from, text, at }),
    photo: (from: string, caption?: string): Inbound => {
      const mediaId = `media.${n + 1}`;
      channel.putMedia(mediaId, Buffer.from("fake-png"), "image/png");
      return { kind: "image", wamid: id(), from, mediaId, mime: "image/png", caption, at };
    },
    voice: (from: string): Inbound => {
      const mediaId = `media.${n + 1}`;
      channel.putMedia(mediaId, Buffer.from("fake-ogg"), "audio/ogg");
      return { kind: "audio", wamid: id(), from, mediaId, mime: "audio/ogg", at };
    },
    tap: (from: string, buttonId: string): Inbound => ({ kind: "button", wamid: id(), from, buttonId, at }),
    lastButtons(phone: string) {
      const m = [...channel.to(phone)].reverse().find((x) => x.type === "buttons");
      if (!m || m.type !== "buttons") throw new Error("no buttons sent");
      return m;
    },
    lastText(phone: string) {
      const m = channel.to(phone).at(-1);
      return m?.type === "text" ? m.text : m?.type === "buttons" ? m.body : "";
    },
  };
}
