import { z } from "zod";

// All env access goes through this file (CLAUDE.md). Nothing secret is logged.
//
// Every external piece has a stand-in, so the flow can be demoed with zero credentials:
//   WHATSAPP_MODE  cloud | fake      (default fake: local simulator at /simulator)
//   CHANNEL        whatsapp | telegram (default whatsapp). telegram ignores WHATSAPP_MODE and needs no Meta account
//   AI_MODE        claude | mock     (default claude if ANTHROPIC_API_KEY is set)
//   SPEECH_MODE    azure | whisper | mock (default azure if SPEECH_KEY+SPEECH_REGION, whisper if WHISPER_API_KEY, else mock)
//   DATA_BACKEND   sheets | memory   (default sheets if SHEET_ID is set)

const blank = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);
const opt = z.preprocess(blank, z.string().trim().optional());

const Schema = z.object({
  CHANNEL: z.preprocess(blank, z.enum(["whatsapp", "telegram"]).default("whatsapp")),
  TELEGRAM_BOT_TOKEN: opt,
  TELEGRAM_WEBHOOK_SECRET: opt,

  WHATSAPP_MODE: z.preprocess(blank, z.enum(["cloud", "fake"]).default("fake")),
  WHATSAPP_ACCESS_TOKEN: opt,
  WHATSAPP_PHONE_NUMBER_ID: opt,
  WHATSAPP_APP_SECRET: opt,
  WHATSAPP_VERIFY_TOKEN: opt,
  WHATSAPP_GRAPH_VERSION: z.preprocess(blank, z.string().default("v23.0")),

  AI_MODE: z.preprocess(blank, z.enum(["claude", "mock"]).optional()),
  ANTHROPIC_API_KEY: opt,
  ANTHROPIC_WORKSPACE_ID: opt,
  ANTHROPIC_MODEL: z.preprocess(blank, z.string().default("claude-sonnet-5-5")),

  SPEECH_MODE: z.preprocess(blank, z.enum(["azure", "whisper", "mock"]).optional()),
  SPEECH_KEY: opt,
  SPEECH_REGION: opt,
  SPEECH_LANGUAGE: opt, // default follows ISA_LANGUAGE (en-US / de-DE)
  WHISPER_API_KEY: opt,
  WHISPER_BASE_URL: z.preprocess(blank, z.string().default("https://api.openai.com/v1")),
  WHISPER_MODEL: z.preprocess(blank, z.string().default("whisper-1")),

  DATA_BACKEND: z.preprocess(blank, z.enum(["sheets", "memory"]).optional()),
  GOOGLE_SERVICE_ACCOUNT_JSON: opt,
  SHEET_ID: opt,

  ALLOWED_PHONES: opt,
  ISA_LANGUAGE: z.preprocess(blank, z.enum(["en", "de"]).default("en")),
  APPROVAL_BUTTONS: z.preprocess(blank, z.enum(["2", "3"]).default("3")),
  PRACTICE_NAME: z.preprocess(blank, z.string().default("Isarbrook Dental")),
  TIMEZONE: z.preprocess(blank, z.string().default("Europe/Berlin")),
  PROPOSAL_TTL_HOURS: z.preprocess(blank, z.coerce.number().positive().default(24)),
  MAX_MEDIA_MB: z.preprocess(blank, z.coerce.number().positive().default(10)),
});

type Raw = z.infer<typeof Schema>;

function load() {
  const raw: Raw = Schema.parse(process.env);
  const need = (name: keyof Raw): string => {
    const v = raw[name];
    if (typeof v !== "string" || !v) throw new Error(`Missing environment variable ${name} (see .env.example)`);
    return v;
  };
  return {
    channel: raw.CHANNEL,
    whatsappMode: raw.WHATSAPP_MODE,
    aiMode: raw.AI_MODE ?? (raw.ANTHROPIC_API_KEY ? "claude" : "mock"),
    speechMode: raw.SPEECH_MODE ?? (raw.SPEECH_KEY && raw.SPEECH_REGION ? "azure" : raw.WHISPER_API_KEY ? "whisper" : "mock"),
    dataBackend: raw.DATA_BACKEND ?? (raw.SHEET_ID ? "sheets" : "memory"),
    model: raw.ANTHROPIC_MODEL,
    anthropicWorkspaceId: raw.ANTHROPIC_WORKSPACE_ID,
    practiceName: raw.PRACTICE_NAME,
    timezone: raw.TIMEZONE,
    speechLanguage: raw.SPEECH_LANGUAGE ?? (raw.ISA_LANGUAGE === "de" ? "de-DE" : "en-US"),
    proposalTtlHours: raw.PROPOSAL_TTL_HOURS,
    maxMediaBytes: raw.MAX_MEDIA_MB * 1024 * 1024,
    allowedPhones: raw.ALLOWED_PHONES,
    language: raw.ISA_LANGUAGE,
    approvalButtons: (raw.APPROVAL_BUTTONS === "2" ? 2 : 3) as 2 | 3,
    /** Only the handshake needs this, so it works before the other WhatsApp values are filled in. */
    whatsappVerifyToken: raw.WHATSAPP_VERIFY_TOKEN ?? "",
    whatsapp: () => ({
      accessToken: need("WHATSAPP_ACCESS_TOKEN"),
      phoneNumberId: need("WHATSAPP_PHONE_NUMBER_ID"),
      appSecret: need("WHATSAPP_APP_SECRET"),
      verifyToken: need("WHATSAPP_VERIFY_TOKEN"),
      graphVersion: raw.WHATSAPP_GRAPH_VERSION,
    }),
    telegram: () => ({ botToken: need("TELEGRAM_BOT_TOKEN"), webhookSecret: need("TELEGRAM_WEBHOOK_SECRET") }),
    azureSpeech: () => ({ key: need("SPEECH_KEY"), region: need("SPEECH_REGION") }),
    whisper: () => ({ apiKey: need("WHISPER_API_KEY"), baseUrl: raw.WHISPER_BASE_URL, model: raw.WHISPER_MODEL }),
    sheets: () => ({ sheetId: need("SHEET_ID"), serviceAccountJson: need("GOOGLE_SERVICE_ACCOUNT_JSON") }),
  };
}

export type Env = ReturnType<typeof load>;

let cached: Env | null = null;
export function env(): Env {
  cached ??= load();
  return cached;
}

/** WhatsApp sends phone numbers as digits only, e.g. "4915112345678". */
export function normalizePhone(p: string): string {
  return p.replace(/[^\d]/g, "");
}

/** For logs: "+49******123". */
export function maskPhone(p: string): string {
  const d = normalizePhone(p);
  return d.length < 6 ? "***" : `+${d.slice(0, 2)}${"*".repeat(Math.max(d.length - 5, 3))}${d.slice(-3)}`;
}
