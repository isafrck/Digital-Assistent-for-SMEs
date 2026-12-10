import type { Repository } from "../data/repository";
import type { AuditAction } from "./types";

/** Append-only audit line. Never message bodies, media or tokens: only what happened. */
export async function audit(repo: Repository, phone: string, action: AuditAction, proposalId?: string, note?: string) {
  try {
    await repo.audit.append({ at: new Date().toISOString(), phone, action, proposalId, note: note?.slice(0, 200) });
  } catch (e) {
    console.error({ msg: "audit append failed", error: (e as Error).message.slice(0, 200) });
  }
}
