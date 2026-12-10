import type { AuditEvent, Person, Proposal, StockItem } from "../core/types";
import type { Repository } from "./repository";
import { DEMO_PEOPLE, DEMO_STOCK } from "./demo-data";
import { randomUUID } from "node:crypto";

/** In-memory store for tests and for running without a Google Sheet. Lost on restart. */
export class MemoryRepository implements Repository {
  data = {
    people: [] as Person[],
    proposals: [] as Proposal[],
    entries: [] as Record<string, unknown>[],
    stock: [] as StockItem[],
    audit: [] as AuditEvent[],
    seen: new Set<string>(),
  };

  constructor(seed: { people?: Person[]; stock?: StockItem[] } = { people: DEMO_PEOPLE, stock: DEMO_STOCK }) {
    this.data.people = structuredClone(seed.people ?? []);
    this.data.stock = structuredClone(seed.stock ?? []);
  }

  people = {
    byPhone: async (phone: string) => structuredClone(this.data.people.find((p) => p.phone === phone && p.active) ?? null),
    touch: async (phone: string, at: string) => {
      const p = this.data.people.find((x) => x.phone === phone);
      if (p) p.lastInboundAt = at;
    },
    listActive: async () => structuredClone(this.data.people.filter((p) => p.active)),
  };

  proposals = {
    insert: async (p: Proposal) => void this.data.proposals.push(structuredClone(p)),
    get: async (id: string) => structuredClone(this.data.proposals.find((p) => p.id === id) ?? null),
    update: async (id: string, patch: Partial<Proposal>) => {
      const i = this.data.proposals.findIndex((p) => p.id === id);
      if (i >= 0) this.data.proposals[i] = { ...this.data.proposals[i], ...structuredClone(patch) };
    },
    pendingFor: async (phone: string) => {
      const open = this.data.proposals.filter((p) => p.phone === phone && (p.status === "pending" || p.status === "awaiting_change"));
      return structuredClone(open.at(-1) ?? null);
    },
  };

  entries = {
    insert: async (row: Record<string, unknown>) => {
      const id = String(row.id ?? randomUUID());
      this.data.entries.push({ ...row, id });
      return id;
    },
  };

  stock = {
    list: async () => structuredClone(this.data.stock),
    adjust: async (item: string, delta: number) => {
      const s = this.data.stock.find((x) => x.item === item);
      if (s) s.onHand += delta;
    },
  };

  audit = { append: async (e: AuditEvent) => void this.data.audit.push(e) };

  seen = {
    has: async (wamid: string) => this.data.seen.has(wamid),
    add: async (wamid: string) => void this.data.seen.add(wamid),
  };
}
