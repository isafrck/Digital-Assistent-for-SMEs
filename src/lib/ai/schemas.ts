import { z } from "zod";

// What Claude returns. Plain data only: Claude has no tools and cannot act.
// One flat schema (nullable fields) covers classify + extract in a single structured-output call.
// [GUESS] CLAUDE.md T2 describes classify then extract_* as separate steps; one call returns the same
// fields and halves the latency on WhatsApp. Split it later if a kind needs its own prompt.

export const AiKind = z.enum(["invoice", "supply_out", "absence", "reminder", "other"]);
export type AiKind = z.infer<typeof AiKind>;

export const ExtractionSchema = z.object({
  kind: AiKind.describe(
    "invoice = invoice/receipt photo or PDF; supply_out = something in the practice ran out or is low; absence = a team member is sick/late/off; reminder = remind someone at a time; other = none of these",
  ),
  summary: z.string().describe("One short German line the sender can check at a glance, max 80 chars"),

  // invoice
  date: z.string().nullable().describe("invoice: date YYYY-MM-DD"),
  vendor: z.string().nullable().describe("invoice: supplier or shop name"),
  description: z.string().nullable().describe("invoice: what was bought, short, German"),
  amount_eur: z.number().nullable().describe("invoice: total gross amount in EUR"),
  vat_eur: z.number().nullable().describe("invoice: VAT amount in EUR if printed"),
  category: z
    .enum(["dental_supplies", "lab", "equipment", "hygiene", "office", "cleaning", "other"])
    .nullable()
    .describe("invoice: category"),

  // supply_out: names only. Quantities and prices come from the stock tab (code), never from the model.
  stock_items: z.array(z.string()).describe("supply_out: matching item names EXACTLY as written in the stock list; empty if none"),

  // absence: no diagnosis field on purpose.
  person_name: z.string().nullable().describe("absence: first name of the absent person; null = the sender"),
  absence_kind: z.enum(["sick", "late", "off"]).nullable().describe("absence: only the type, never a symptom or reason"),
  from: z.string().nullable().describe("absence: first day YYYY-MM-DD"),
  to: z.string().nullable().describe("absence: last day YYYY-MM-DD"),

  // reminder
  reminder_text: z.string().nullable().describe("reminder: what to remind about, short German imperative"),
  due_at: z.string().nullable().describe("reminder: local date-time YYYY-MM-DDTHH:mm"),
  for_person: z.string().nullable().describe("reminder: first name of who should be reminded; null = the sender"),

  uncertain_fields: z.array(z.string()).describe("Names of fields you could not read or are unsure about"),
  question: z.string().nullable().describe("other: one short friendly German question back to the sender"),
});

export type Extraction = z.infer<typeof ExtractionSchema>;

export function emptyExtraction(kind: AiKind = "other"): Extraction {
  return {
    kind,
    summary: "",
    date: null,
    vendor: null,
    description: null,
    amount_eur: null,
    vat_eur: null,
    category: null,
    stock_items: [],
    person_name: null,
    absence_kind: null,
    from: null,
    to: null,
    reminder_text: null,
    due_at: null,
    for_person: null,
    uncertain_fields: [],
    question: null,
  };
}
