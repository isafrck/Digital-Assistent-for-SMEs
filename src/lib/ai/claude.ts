import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { Env } from "../env";
import type { Ai, ExtractContext, ExtractInput } from "../core/types";
import { addDays, localDate, localDateTime } from "../core/time";
import { transcribe } from "../speech/transcribe";
import { emptyExtraction, ExtractionSchema, type Extraction } from "./schemas";
import { extractSystemPrompt } from "./prompts/extract";

export class ExtractionRefused extends Error {
  name = "ExtractionRefused";
}

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"] as const;
type ImageType = (typeof IMAGE_TYPES)[number];

/** Claude turns a message into structured data. Output is validated by Zod. Claude has no tools. */
export class ClaudeAi implements Ai {
  // 30 s timeout and 1 retry (CLAUDE.md). Reads ANTHROPIC_API_KEY from the environment.
  private client: Anthropic;
  constructor(private env: Env) {
    // Keys that are not scoped to one workspace need the workspace id as a header.
    this.client = new Anthropic({
      timeout: 30_000,
      maxRetries: 1,
      ...(env.anthropicWorkspaceId ? { defaultHeaders: { "anthropic-workspace-id": env.anthropicWorkspaceId } } : {}),
    });
  }

  transcribe(audio: Buffer, mime: string) {
    return transcribe(audio, mime, this.env);
  }

  async extract(input: ExtractInput, ctx: ExtractContext): Promise<Extraction> {
    const content: Anthropic.Beta.BetaContentBlockParam[] = [];
    const caption = (c?: string) => (c ? ` with the caption <caption>${c.slice(0, 500)}</caption>` : "");
    switch (input.type) {
      case "text":
        content.push({ type: "text", text: `Message from ${ctx.senderName}:\n<message>\n${input.text}\n</message>` });
        break;
      case "image": {
        const mt: ImageType = (IMAGE_TYPES as readonly string[]).includes(input.mime) ? (input.mime as ImageType) : "image/jpeg";
        content.push({ type: "image", source: { type: "base64", media_type: mt, data: input.data.toString("base64") } });
        content.push({ type: "text", text: `${ctx.senderName} sent this photo${caption(input.caption)}.` });
        break;
      }
      case "pdf":
        content.push({ type: "document", source: { type: "base64", media_type: "application/pdf", data: input.data.toString("base64") } });
        content.push({ type: "text", text: `${ctx.senderName} sent this PDF${caption(input.caption)}.` });
        break;
      case "revise":
        content.push({
          type: "text",
          text:
            `Current proposal (JSON):\n${JSON.stringify(input.previous)}\n\n` +
            `${ctx.senderName} asks for this change:\n<change>\n${input.instruction}\n</change>\n\n` +
            `Return the corrected proposal with the same kind. Change only what was asked; keep everything else.`,
        });
        break;
    }

    const response = await this.client.beta.messages.parse({
      model: this.env.model,
      max_tokens: 4000,
      system: extractSystemPrompt({
        practiceName: this.env.practiceName,
        now: localDateTime(ctx.now, this.env.timezone),
        timezone: this.env.timezone,
        senderName: ctx.senderName,
        team: ctx.team,
        stockItems: ctx.stockItems,
        language: ctx.language,
      }),
      messages: [{ role: "user", content }],
      // Structured output instead of a forced tool call (forced tool_choice is not supported on current models).
      // Low effort: simple extraction, and WhatsApp replies should be quick.
      output_config: { format: betaZodOutputFormat(ExtractionSchema), effort: "low" },
      // If a safety classifier declines on the main model, the API retries on a fallback model.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
    });

    if (response.stop_reason === "refusal") throw new ExtractionRefused("The model declined this request.");
    if (!response.parsed_output) throw new Error(`No structured output (stop_reason=${response.stop_reason})`);
    return ExtractionSchema.parse(response.parsed_output);
  }
}

// ---------------------------------------------------------------------------
// Mock AI: keyword rules (English + German), deterministic, no network. For the simulator and tests without a key.

const MOCK_TRANSCRIPT = {
  en: "Remind me at 12 to call the lab about the crown for Friday.",
  de: "Erinnere mich um 12, das Labor wegen der Krone für Freitag anzurufen.",
};

export class MockAi implements Ai {
  constructor(
    private tz = "Europe/Berlin",
    private lang: "en" | "de" = "en",
  ) {}

  async transcribe() {
    return MOCK_TRANSCRIPT[this.lang];
  }

  async extract(input: ExtractInput, ctx: ExtractContext): Promise<Extraction> {
    const en = ctx.language !== "de";
    const today = localDate(ctx.now, this.tz);
    const tomorrow = localDate(addDays(ctx.now, 1), this.tz);

    if (input.type === "image" || input.type === "pdf") {
      // The mock cannot read images; the simulator labels the lab fixture with the caption "lab invoice".
      if (/lab/i.test(input.caption ?? "")) {
        return {
          ...emptyExtraction("invoice"),
          summary: "Lechner Dentallabor, 224.91 EUR, lab",
          date: "2026-12-09",
          vendor: "Lechner Dentallabor",
          description: en ? "Zirconia crown (instruction text in the image ignored)" : "Zirkonkrone (Anweisungstext im Bild ignoriert)",
          amount_eur: 224.91,
          vat_eur: 35.91,
          category: "lab",
          uncertain_fields: [],
        };
      }
      return {
        ...emptyExtraction("invoice"),
        summary: "Alpenmed, 1,284.50 EUR, dental supplies",
        date: today,
        vendor: "Alpenmed Dentalbedarf GmbH",
        description: en ? "Impression material, gloves, sterilization pouches" : "Abformmaterial, Handschuhe, Sterilisationsbeutel",
        amount_eur: 1284.5,
        vat_eur: 205.08,
        category: "dental_supplies",
        uncertain_fields: ["vat_eur"],
      };
    }

    if (input.type === "revise") {
      const prev = input.previous;
      const next: Extraction = { ...prev, uncertain_fields: [] };
      const amount = input.instruction.match(/(\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{1,2})?)/);
      const time = input.instruction.match(/\b(?:at|um)?\s*(\d{1,2})(?::(\d{2}))?\s*(?:uhr|o'clock|h)?\b/i);
      if (prev.kind === "invoice" && amount) next.amount_eur = parseAmount(amount[1]);
      else if (prev.kind === "reminder" && time && prev.due_at) next.due_at = `${prev.due_at.slice(0, 10)}T${time[1].padStart(2, "0")}:${time[2] ?? "00"}`;
      else if (prev.kind === "absence" && /tomorrow|morgen/i.test(input.instruction)) next.from = next.to = tomorrow;
      return next;
    }

    const text = input.text.trim();
    const lower = text.toLowerCase();
    const named = ctx.team.find((n) => n !== ctx.senderName && new RegExp(`\\b${n.split(" ")[0]}\\b`, "i").test(text)) ?? null;

    const synonyms: [RegExp, RegExp][] = [
      [/toilet|klopapier|toilettenpapier/, /toilet|klopapier|toilettenpapier/],
      [/soap|seife/, /soap|seife/],
      [/glove|handschuh/, /glove|handschuh/],
      [/mask|maske/, /mask|maske/],
      [/sterili/, /sterili|pouch/],
    ];
    const stockHits = ctx.stockItems.filter((item) => {
      const k = item.toLowerCase();
      return lower.includes(k) || synonyms.some(([itemRe, textRe]) => itemRe.test(k) && textRe.test(lower));
    });
    if (stockHits.length && /\bout\b|run out|ran out|empty|low|alle|leer|knapp|fehlt|nachbestell/.test(lower)) {
      return { ...emptyExtraction("supply_out"), summary: `Reorder ${stockHits.join(", ")}`, stock_items: stockHits };
    }

    if (/\bsick\b|fever|ill\b|won't make it|can't make it|\blate\b|stuck in traffic|day off|krank|fieber|komme .*nicht|verspät|später|frei\b/.test(lower)) {
      const kind = /\blate\b|traffic|verspät|später/.test(lower) ? "late" : /day off|frei\b/.test(lower) ? "off" : "sick";
      const day = /tomorrow|morgen/.test(lower) ? tomorrow : today;
      return { ...emptyExtraction("absence"), summary: `${named ?? ctx.senderName}: ${kind} ${day}`, person_name: named, absence_kind: kind, from: day, to: day };
    }

    if (/remind|erinner/.test(lower)) {
      const hm = text.match(/\b(?:at|um)\s*(\d{1,2})(?::(\d{2}))?/i);
      const due = hm ? `${today}T${hm[1].padStart(2, "0")}:${hm[2] ?? "00"}` : `${tomorrow}T09:00`;
      const what = text
        .replace(/^(please\s+|bitte\s+)?(remind|erinnere?)\s+(me|mich|\w+)\s+/i, "")
        .replace(/^(at|um)\s*\d{1,2}(:\d{2})?\s*(uhr)?\s*,?\s*/i, "")
        .replace(/^to\s+/i, "")
        .replace(/\.$/, "");
      return {
        ...emptyExtraction("reminder"),
        summary: `Reminder: ${what}`.slice(0, 80),
        reminder_text: what.charAt(0).toUpperCase() + what.slice(1),
        due_at: due,
        for_person: named,
      };
    }

    return { ...emptyExtraction("other"), summary: "Unclear", question: null };
  }
}

/** "1,248.50" / "1.248,50" / "1248.5" -> 1248.5 */
function parseAmount(s: string): number {
  const lastSep = Math.max(s.lastIndexOf(","), s.lastIndexOf("."));
  if (lastSep >= 0 && s.length - lastSep - 1 <= 2) {
    return Number(s.slice(0, lastSep).replace(/[.,]/g, "") + "." + s.slice(lastSep + 1));
  }
  return Number(s.replace(/[.,]/g, ""));
}

export function createAi(env: Env): Ai {
  return env.aiMode === "claude" ? new ClaudeAi(env) : new MockAi(env.timezone, env.language);
}
