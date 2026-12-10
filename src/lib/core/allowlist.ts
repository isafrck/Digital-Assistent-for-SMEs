import type { Repository } from "../data/repository";
import type { Person } from "./types";

const digits = (p: string) => p.replace(/[^\d]/g, "");

/**
 * The allow-list replaces login and roles. Source: the sheet's `people` tab, or, if set,
 * ALLOWED_PHONES ("+4915112345678:Clara,+4917687654321:Lena"), which overrides the tab.
 */
export function parseAllowedPhones(raw: string | undefined): Person[] {
  if (!raw) return [];
  return raw
    .split(",")
    .map((part) => {
      const [phone, ...name] = part.split(":");
      const p = digits(phone ?? "");
      return { phone: p, name: name.join(":").trim() || p, active: true };
    })
    .filter((p) => p.phone);
}

export async function listTeam(repo: Repository, allowedPhones?: string): Promise<Person[]> {
  const fromEnv = parseAllowedPhones(allowedPhones);
  if (!fromEnv.length) return repo.people.listActive();
  // Keep lastInboundAt from the sheet where we know the person.
  const sheet = await repo.people.listActive().catch(() => [] as Person[]);
  return fromEnv.map((p) => ({ ...p, ...sheet.find((s) => s.phone === p.phone), name: p.name }));
}

export async function findPerson(repo: Repository, phone: string, allowedPhones?: string): Promise<Person | null> {
  const p = digits(phone);
  if (!parseAllowedPhones(allowedPhones).length) return repo.people.byPhone(p);
  return (await listTeam(repo, allowedPhones)).find((x) => x.phone === p) ?? null;
}

export function findByName(team: Person[], name: string | null | undefined): Person | null {
  if (!name) return null;
  const n = name.trim().toLowerCase();
  return team.find((p) => p.name.toLowerCase() === n || p.name.toLowerCase().split(" ")[0] === n.split(" ")[0]) ?? null;
}

/** WhatsApp 24-hour rule: Isa may only write first to someone who wrote to Isa in the last 24 h. */
export function inWindow(p: Person, at: Date): boolean {
  if (!p.lastInboundAt) return false;
  const last = Date.parse(p.lastInboundAt);
  return at.getTime() - last < 24 * 3_600_000 && at.getTime() >= last - 60_000;
}
