import type { Channel } from "../channels/channel";
import type { Repository } from "../data/repository";
import type { Ai, Scheduler } from "./types";

export type CoreConfig = {
  timezone: string;
  proposalTtlHours: number;
  maxMediaBytes: number;
  allowedPhones?: string;
  /** 3 = Bestätigen / Ändern / Verwerfen (ARCHITECTURE §12.3), 2 = Bestätigen / Ändern (design guide). Open with Daniele. */
  approvalButtons: 2 | 3;
};

export type CoreDeps = {
  repo: Repository;
  channel: Channel;
  ai: Ai;
  scheduler?: Scheduler;
  config?: Partial<CoreConfig>;
  now?: () => Date;
};

export const DEFAULT_CONFIG: CoreConfig = { timezone: "Europe/Berlin", proposalTtlHours: 24, maxMediaBytes: 10 * 1024 * 1024, approvalButtons: 3 };

export function cfg(deps: Pick<CoreDeps, "config">): CoreConfig {
  return { ...DEFAULT_CONFIG, ...deps.config };
}
export const nowOf = (deps: Pick<CoreDeps, "now">) => (deps.now ? deps.now() : new Date());
