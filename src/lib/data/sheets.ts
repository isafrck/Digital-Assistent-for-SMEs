import { auth as gauth, sheets as sheetsApi, type sheets_v4 } from "@googleapis/sheets";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import type { AuditEvent, Person, Proposal, StockItem } from "../core/types";
import type { Repository } from "./repository";
import { normalizePhone } from "../env";

// Google Sheets implementation of the Repository. One spreadsheet, shared ONLY with the
// service account and the team (never "anyone with the link"). Headers in row 1.
// [GUESS] uses @googleapis/sheets (the Sheets-only package of googleapis): same API, smaller install.

export const TABS = {
  people: ["phone_e164", "name", "role_label", "active", "last_inbound_at"],
  proposals: ["id", "phone", "kind", "status", "summary", "payload_json", "created_at", "decided_at", "expires_at"],
  entries: [
    "id",
    "kind",
    "date",
    "vendor_or_title",
    "items_json",
    "amount_eur",
    "vat_eur",
    "category",
    "person",
    "from",
    "to",
    "due_at",
    "status",
    "proposal_id",
    "created_by",
    "created_at",
  ],
  stock: ["item", "on_hand", "reorder_level", "unit", "price_eur", "vendor"],
  audit: ["at", "phone", "action", "proposal_id", "note"],
  wa_events: ["wamid", "received_at"],
} as const;
export type Tab = keyof typeof TABS;

export function parseServiceAccount(raw: string): { client_email: string; private_key: string } {
  const text = raw.trim().startsWith("{") ? raw : Buffer.from(raw, "base64").toString("utf8");
  return z.object({ client_email: z.string(), private_key: z.string() }).passthrough().parse(JSON.parse(text));
}

export function sheetsClient(serviceAccountJson: string): sheets_v4.Sheets {
  const credentials = parseServiceAccount(serviceAccountJson);
  const authClient = new gauth.JWT({ email: credentials.client_email, key: credentials.private_key, scopes: ["https://www.googleapis.com/auth/spreadsheets"] });
  return sheetsApi({ version: "v4", auth: authClient });
}

type Cell = string | number | boolean;
const num = (v: string | undefined) => Number(String(v ?? "").replace(",", ".")) || 0;
const bool = (v: string | undefined) => String(v ?? "").trim().toUpperCase() !== "FALSE";

export class SheetsRepository implements Repository {
  private api: sheets_v4.Sheets;
  // Fast in-process dedupe in front of the sheet: Meta may deliver the same event twice within ms.
  private seenLocal = new Set<string>();
  private peopleCache: { at: number; people: Person[] } | null = null;

  constructor(private cfg: { sheetId: string; serviceAccountJson: string }) {
    this.api = sheetsClient(cfg.serviceAccountJson);
  }

  private async read(tab: Tab): Promise<string[][]> {
    const res = await this.api.spreadsheets.values.get({ spreadsheetId: this.cfg.sheetId, range: `${tab}!A:Z` });
    return (res.data.values as string[][] | undefined) ?? [];
  }
  private async append(tab: Tab, row: Cell[]) {
    await this.api.spreadsheets.values.append({
      spreadsheetId: this.cfg.sheetId,
      range: `${tab}!A1`,
      valueInputOption: "RAW",
      insertDataOption: "INSERT_ROWS",
      requestBody: { values: [row.map((c) => String(c))] },
    });
  }
  private async updateRow(tab: Tab, rowNumber: number, row: Cell[]) {
    await this.api.spreadsheets.values.update({
      spreadsheetId: this.cfg.sheetId,
      range: `${tab}!A${rowNumber}`,
      valueInputOption: "RAW",
      requestBody: { values: [row.map((c) => String(c))] },
    });
  }
  private obj<T extends Tab>(tab: T, row: string[]): Record<(typeof TABS)[T][number], string> {
    const o: Record<string, string> = {};
    TABS[tab].forEach((h, i) => (o[h] = row[i] ?? ""));
    return o as Record<(typeof TABS)[T][number], string>;
  }

  // --- people -------------------------------------------------------------
  private async allPeople(): Promise<Person[]> {
    // Cached for 30 s to stay well under the Sheets quota (~60 requests/min).
    if (this.peopleCache && Date.now() - this.peopleCache.at < 30_000) return this.peopleCache.people;
    const people = (await this.read("people"))
      .slice(1)
      .map((r) => this.obj("people", r))
      .filter((o) => o.phone_e164)
      .map((o) => ({
        phone: normalizePhone(o.phone_e164),
        name: o.name || o.phone_e164,
        roleLabel: o.role_label || undefined,
        active: bool(o.active),
        lastInboundAt: o.last_inbound_at || undefined,
      }));
    this.peopleCache = { at: Date.now(), people };
    return people;
  }

  people = {
    byPhone: async (phone: string) => (await this.allPeople()).find((p) => p.phone === phone && p.active) ?? null,
    listActive: async () => (await this.allPeople()).filter((p) => p.active),
    touch: async (phone: string, at: string) => {
      const rows = await this.read("people");
      const i = rows.findIndex((r, idx) => idx > 0 && normalizePhone(r[0] ?? "") === phone);
      if (i < 1) return;
      const row = TABS.people.map((_, c) => rows[i][c] ?? "");
      row[4] = at;
      await this.updateRow("people", i + 1, row);
      const cached = this.peopleCache?.people.find((p) => p.phone === phone);
      if (cached) cached.lastInboundAt = at;
    },
  };

  // --- proposals ----------------------------------------------------------
  private toRow(p: Proposal): Cell[] {
    return [p.id, p.phone, p.kind, p.status, p.summary, JSON.stringify(p.payload), p.createdAt, p.decidedAt ?? "", p.expiresAt];
  }
  private fromRow(r: string[]): Proposal {
    const o = this.obj("proposals", r);
    return {
      id: o.id,
      phone: o.phone,
      kind: o.kind as Proposal["kind"],
      status: o.status as Proposal["status"],
      summary: o.summary,
      payload: JSON.parse(o.payload_json || "null"),
      createdAt: o.created_at,
      decidedAt: o.decided_at || undefined,
      expiresAt: o.expires_at,
    };
  }
  private async findProposal(id: string) {
    const rows = await this.read("proposals");
    for (let i = rows.length - 1; i >= 1; i--) if (rows[i][0] === id) return { rowNumber: i + 1, p: this.fromRow(rows[i]) };
    return null;
  }

  proposals = {
    insert: async (p: Proposal) => this.append("proposals", this.toRow(p)),
    get: async (id: string) => (await this.findProposal(id))?.p ?? null,
    update: async (id: string, patch: Partial<Proposal>) => {
      const f = await this.findProposal(id);
      if (f) await this.updateRow("proposals", f.rowNumber, this.toRow({ ...f.p, ...patch }));
    },
    pendingFor: async (phone: string) => {
      const rows = (await this.read("proposals")).slice(1);
      for (let i = rows.length - 1; i >= 0; i--) {
        const p = this.fromRow(rows[i]);
        if (p.phone === phone && (p.status === "pending" || p.status === "awaiting_change")) return p;
      }
      return null;
    },
  };

  // --- entries ------------------------------------------------------------
  entries = {
    insert: async (row: Record<string, unknown>) => {
      const id = String(row.id ?? randomUUID());
      const full: Record<string, unknown> = { ...row, id };
      await this.append(
        "entries",
        TABS.entries.map((h) => {
          const v = full[h];
          if (v == null) return "";
          return typeof v === "object" ? JSON.stringify(v) : String(v);
        }),
      );
      return id;
    },
  };

  // --- stock --------------------------------------------------------------
  stock = {
    list: async (): Promise<StockItem[]> =>
      (await this.read("stock"))
        .slice(1)
        .map((r) => this.obj("stock", r))
        .filter((o) => o.item)
        .map((o) => ({
          item: o.item,
          onHand: num(o.on_hand),
          reorderLevel: num(o.reorder_level),
          unit: o.unit,
          priceEur: num(o.price_eur),
          vendor: o.vendor,
        })),
    adjust: async (item: string, delta: number) => {
      const rows = await this.read("stock");
      const i = rows.findIndex((r, idx) => idx > 0 && r[0] === item);
      if (i < 1) return;
      const row = TABS.stock.map((_, c) => rows[i][c] ?? "");
      row[1] = String(num(row[1]) + delta);
      await this.updateRow("stock", i + 1, row);
    },
  };

  // --- audit + dedupe -----------------------------------------------------
  audit = {
    append: async (e: AuditEvent) => this.append("audit", [e.at, e.phone, e.action, e.proposalId ?? "", e.note ?? ""]),
  };

  seen = {
    has: async (wamid: string) => {
      if (this.seenLocal.has(wamid)) return true;
      // After a restart the local set is empty, so also check the sheet.
      return (await this.read("wa_events")).some((r) => r[0] === wamid);
    },
    add: async (wamid: string) => {
      this.seenLocal.add(wamid);
      await this.append("wa_events", [wamid, new Date().toISOString()]);
    },
  };
}
