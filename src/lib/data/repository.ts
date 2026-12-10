import type { AuditEvent, Person, Proposal, StockItem } from "../core/types";

/** The only data interface core uses. Swap Sheets for Postgres later without touching core. */
export interface Repository {
  people: {
    byPhone(phone: string): Promise<Person | null>;
    touch(phone: string, at: string): Promise<void>;
    listActive(): Promise<Person[]>;
  };
  proposals: {
    insert(p: Proposal): Promise<void>;
    get(id: string): Promise<Proposal | null>;
    update(id: string, patch: Partial<Proposal>): Promise<void>;
    /** The newest open proposal of this phone (pending or awaiting_change). */
    pendingFor(phone: string): Promise<Proposal | null>;
  };
  entries: { insert(row: Record<string, unknown>): Promise<string> };
  stock: { list(): Promise<StockItem[]>; adjust(item: string, delta: number): Promise<void> };
  audit: { append(e: AuditEvent): Promise<void> };
  seen: { has(wamid: string): Promise<boolean>; add(wamid: string): Promise<void> };
}
