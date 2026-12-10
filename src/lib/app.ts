import type { Channel } from "./channels/channel";
import { FakeChannel } from "./channels/fake";
import { WhatsAppChannel } from "./channels/whatsapp/client";
import { TelegramChannel } from "./channels/telegram/client";
import type { CoreDeps } from "./core/deps";
import type { Repository } from "./data/repository";
import { MemoryRepository } from "./data/memory";
import { createAi } from "./ai/claude";
import { TimerScheduler } from "./reminders";
import { env } from "./env";

// Wiring: picks real or stand-in implementations from env. Core itself never reads env or globals.

type App = { deps: CoreDeps; fake?: FakeChannel; memory?: MemoryRepository };
const g = globalThis as unknown as { __isaApp?: Promise<App> };

async function build(): Promise<App> {
  const e = env();
  let repo: Repository;
  let memory: MemoryRepository | undefined;
  if (e.dataBackend === "sheets") {
    const { SheetsRepository } = await import("./data/sheets");
    repo = new SheetsRepository(e.sheets());
  } else {
    repo = memory = new MemoryRepository();
  }

  let channel: Channel;
  let fake: FakeChannel | undefined;
  if (e.channel === "telegram") {
    channel = new TelegramChannel({ botToken: e.telegram().botToken, maxMediaBytes: e.maxMediaBytes });
  } else if (e.whatsappMode === "cloud") {
    const w = e.whatsapp();
    channel = new WhatsAppChannel({ accessToken: w.accessToken, phoneNumberId: w.phoneNumberId, graphVersion: w.graphVersion, maxMediaBytes: e.maxMediaBytes });
  } else {
    channel = fake = new FakeChannel();
  }

  console.info({
    msg: "Isa started",
    channel: e.channel,
    whatsapp: e.channel === "telegram" ? "off" : e.whatsappMode,
    ai: e.aiMode === "claude" ? e.model : "mock",
    speech: e.speechMode,
    data: e.dataBackend,
  });

  return {
    deps: {
      repo,
      channel,
      ai: createAi(e),
      scheduler: new TimerScheduler(),
      config: { timezone: e.timezone, proposalTtlHours: e.proposalTtlHours, maxMediaBytes: e.maxMediaBytes, allowedPhones: e.allowedPhones, approvalButtons: e.approvalButtons, language: e.language },
    },
    fake,
    memory,
  };
}

/** One instance per server process (survives Next.js dev hot reloads). */
export function getApp(): Promise<App> {
  g.__isaApp ??= build().catch((err) => {
    g.__isaApp = undefined;
    throw err;
  });
  return g.__isaApp;
}
