import { randomUUID } from "node:crypto";
import type { Extraction } from "../ai/schemas";
import { findByName, inWindow } from "./allowlist";
import { messages, type Lang } from "./messages";
import { buildOrder } from "./orders";
import { ProposalPayloadSchema, type ProposalPayload } from "./payload";
import { addDays, localDate, zonedToDate } from "./time";
import type { Person, Proposal, StockItem } from "./types";

export type BuildContext = {
  sender: Person;
  team: Person[];
  stock: StockItem[];
  source: ProposalPayload["source"];
  transcript?: string;
  now: Date;
  timezone: string;
  ttlHours: number;
  lang: Lang;
};

/** Either a proposal to show with buttons, or a plain reply (nothing to confirm). */
export type BuildResult = { proposal: Proposal } | { reply: string };

export function buildProposal(x: Extraction, ctx: BuildContext): BuildResult {
  const t = messages(ctx.lang);
  const base = {
    id: randomUUID().replace(/-/g, "").slice(0, 16),
    phone: ctx.sender.phone,
    status: "pending" as const,
    createdAt: ctx.now.toISOString(),
    expiresAt: new Date(ctx.now.getTime() + ctx.ttlHours * 3_600_000).toISOString(),
  };
  const payload: ProposalPayload = { source: ctx.source, transcript: ctx.transcript, extraction: x };

  switch (x.kind) {
    case "invoice":
      return { proposal: { ...base, kind: "invoice", summary: x.summary, payload } };

    case "supply_out": {
      const order = buildOrder(ctx.stock, x.stock_items);
      if (!order) return { reply: t.stockNotFound(ctx.stock.map((s) => s.item)) };
      payload.order = order;
      return { proposal: { ...base, kind: "order", summary: `Order ${order.vendor}, ${order.totalEur.toFixed(2)} EUR`, payload } };
    }

    case "absence": {
      const person = findByName(ctx.team, x.person_name)?.name ?? x.person_name ?? ctx.sender.name;
      payload.person = person;
      if (!x.from) {
        x.from = localDate(ctx.now, ctx.timezone);
        x.uncertain_fields.push("from");
      }
      x.to ??= x.from;
      x.absence_kind ??= "sick";
      return { proposal: { ...base, kind: "absence", summary: `${person}: ${x.absence_kind} ${x.from}`, payload } };
    }

    case "reminder": {
      const target = findByName(ctx.team, x.for_person) ?? ctx.sender;
      let dueAt = x.due_at;
      if (!dueAt || !zonedToDate(dueAt, ctx.timezone)) {
        dueAt = `${localDate(addDays(ctx.now, 1), ctx.timezone)}T09:00`;
        x.uncertain_fields.push("due_at");
      }
      payload.remind = { phone: target.phone, name: target.name, text: x.reminder_text ?? x.summary, dueAt };
      return { proposal: { ...base, kind: "reminder", summary: `Reminder ${target.name} ${dueAt}`, payload } };
    }

    default:
      return { reply: x.question ?? t.cannotDo };
  }
}

export function payloadOf(p: Proposal): ProposalPayload {
  return ProposalPayloadSchema.parse(p.payload);
}

/** The WhatsApp body for a proposal (≤ 1024 chars). */
export function renderProposal(p: Proposal, ctx: { sender: Person; team: Person[]; now: Date; timezone: string; lang: Lang }): string {
  const t = messages(ctx.lang);
  const pl = payloadOf(p);
  const x = pl.extraction;
  const q = (f: string) => (x.uncertain_fields.includes(f) ? " (?)" : "");
  const transcript = pl.transcript?.slice(0, 300);
  let body: string;
  switch (p.kind) {
    case "invoice":
      body = t.proposalInvoice(x, q, transcript);
      break;
    case "order":
      body = t.proposalOrder(pl.order!);
      break;
    case "absence":
      body = t.proposalAbsence(pl.person ?? ctx.sender.name, (pl.person ?? ctx.sender.name) === ctx.sender.name, x, q);
      break;
    case "reminder": {
      const r = pl.remind!;
      body = t.proposalReminder(r, r.phone === ctx.sender.phone, q, transcript);
      const target = ctx.team.find((t) => t.phone === r.phone);
      const due = zonedToDate(r.dueAt, ctx.timezone);
      if (r.phone !== ctx.sender.phone && target && due && !inWindow(target, due)) body += `\n\n${t.reminderOutsideWindow(target.name)}`;
      break;
    }
  }
  if (x.uncertain_fields.length) body += `\n\n${t.uncertainHint}`;
  return body.slice(0, 1024);
}
