// Shared contracts (CLAUDE.md "Shared contracts"). Change only with a heads-up to the team.
import type { Extraction } from "../ai/schemas";

export type Person = { phone: string; name: string; roleLabel?: string; active: boolean; lastInboundAt?: string };

export type Inbound =
  | { kind: "text"; wamid: string; from: string; text: string; at: string }
  | { kind: "image" | "audio" | "document"; wamid: string; from: string; mediaId: string; mime: string; caption?: string; at: string }
  | { kind: "button"; wamid: string; from: string; buttonId: string; at: string } // "p:{proposalId}:{confirm|change|discard}"
  | { kind: "unsupported"; wamid: string; from: string; rawType: string; at: string }; // [addition] so we can answer politely

export type ProposalKind = "invoice" | "order" | "absence" | "reminder";
export type ProposalStatus = "pending" | "awaiting_change" | "confirmed" | "discarded" | "expired";
export type Proposal = {
  id: string;
  phone: string;
  kind: ProposalKind;
  status: ProposalStatus;
  summary: string; // German text shown to the user
  payload: unknown; // validated by ProposalPayloadSchema (core/payload.ts)
  createdAt: string;
  decidedAt?: string;
  expiresAt: string;
};

export type StockItem = { item: string; onHand: number; reorderLevel: number; unit: string; priceEur: number; vendor: string };

export type OrderLine = { item: string; qty: number; unit: string; priceEur: number; vendor: string; onHand?: number; reorderLevel?: number };

export type AuditEvent = { at: string; phone: string; action: AuditAction; proposalId?: string; note?: string };
export type AuditAction =
  | "received"
  | "proposed"
  | "confirmed"
  | "changed"
  | "discarded"
  | "refused"
  | "expired"
  | "reminder_sent"
  | "send_failed"
  | "error";

/** What core needs from the AI layer. Injected, so tests run without keys. */
export interface Ai {
  extract(input: ExtractInput, ctx: ExtractContext): Promise<Extraction>;
  transcribe(audio: Buffer, mime: string): Promise<string>;
}
export type ExtractInput =
  | { type: "text"; text: string }
  | { type: "image"; data: Buffer; mime: string; caption?: string }
  | { type: "pdf"; data: Buffer; caption?: string }
  | { type: "revise"; previous: Extraction; instruction: string };
export type ExtractContext = { senderName: string; team: string[]; stockItems: string[]; now: Date; language: "en" | "de" };

/** Runs a reminder later. The demo implementation is an in-process timer (lib/reminders.ts). */
export interface Scheduler {
  at(when: Date, id: string, job: () => Promise<void>): void;
}
