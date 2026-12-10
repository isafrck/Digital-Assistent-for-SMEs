import { audit } from "./audit";
import { findPerson, inWindow, listTeam } from "./allowlist";
import { parseButtonId } from "./buttons";
import { cfg, nowOf, type CoreDeps } from "./deps";
import { messages } from "./messages";
import { payloadOf } from "./proposal";
import { localDate, zonedToDate } from "./time";
import type { Inbound, Person, Proposal } from "./types";

// Button tap -> confirm / change / discard.
// The proposal is re-read from the store; the button id alone is never trusted.
// Only the phone that created the proposal can decide on it (this replaces roles).

type ButtonMsg = Extract<Inbound, { kind: "button" }>;

export async function decide(msg: ButtonMsg, deps: Omit<CoreDeps, "ai"> & Partial<Pick<CoreDeps, "ai">>): Promise<void> {
  const { repo, channel } = deps;
  const c = cfg(deps);
  const t = messages(c.language);
  const now = nowOf(deps);

  const sender = await findPerson(repo, msg.from, c.allowedPhones);
  if (!sender) return; // intake() already refused unknown numbers
  const parsed = parseButtonId(msg.buttonId);
  if (!parsed) return channel.sendText(sender.phone, t.unknownButton);

  const p = await repo.proposals.get(parsed.proposalId);
  if (!p || p.phone !== sender.phone) {
    await audit(repo, sender.phone, "refused", parsed.proposalId, "not found or not the sender's proposal");
    return channel.sendText(sender.phone, t.notYours);
  }
  if (p.status === "confirmed") return channel.sendText(sender.phone, t.alreadySaved); // double tap: idempotent
  if (p.status !== "pending" && p.status !== "awaiting_change") return channel.sendText(sender.phone, t.notOpen);
  if (Date.parse(p.expiresAt) < now.getTime()) {
    await repo.proposals.update(p.id, { status: "expired", decidedAt: now.toISOString() });
    await audit(repo, sender.phone, "expired", p.id);
    return channel.sendText(sender.phone, t.expired);
  }

  if (parsed.action === "discard") {
    await repo.proposals.update(p.id, { status: "discarded", decidedAt: now.toISOString() });
    await audit(repo, sender.phone, "discarded", p.id);
    return channel.sendText(sender.phone, t.discarded);
  }
  if (parsed.action === "change") {
    await repo.proposals.update(p.id, { status: "awaiting_change" });
    await audit(repo, sender.phone, "changed", p.id, "asked what to change");
    return channel.sendText(sender.phone, t.askChange);
  }

  // Confirm: mark first (so a second tap is a no-op), then write, then side effects.
  await repo.proposals.update(p.id, { status: "confirmed", decidedAt: now.toISOString() });
  await confirm(p, sender, deps, now);
}

async function confirm(p: Proposal, sender: Person, deps: Omit<CoreDeps, "ai">, now: Date) {
  const { repo, channel, scheduler } = deps;
  const c = cfg(deps);
  const t = messages(c.language);
  const pl = payloadOf(p);
  const x = pl.extraction;
  const base = { kind: p.kind, proposal_id: p.id, created_by: sender.name, created_at: now.toISOString(), date: localDate(now, c.timezone) };

  switch (p.kind) {
    case "invoice": {
      await repo.entries.insert({
        ...base,
        date: x.date ?? base.date,
        vendor_or_title: [x.vendor, x.description].filter(Boolean).join(": "),
        amount_eur: x.amount_eur ?? "",
        vat_eur: x.vat_eur ?? "",
        category: x.category ?? "",
        status: "booked",
      });
      await audit(repo, sender.phone, "confirmed", p.id, "invoice");
      return channel.sendText(sender.phone, t.savedInvoice(x.vendor));
    }

    case "order": {
      const o = pl.order!;
      // Ordering is simulated: no real Flink / supplier call. Stock is updated as if delivered.
      await repo.entries.insert({
        ...base,
        vendor_or_title: `Bestellung ${o.vendor}`,
        items_json: o.lines.map(({ item, qty, unit, priceEur }) => ({ item, qty, unit, price_eur: priceEur })),
        amount_eur: o.totalEur,
        category: "supplies",
        status: "ordered (simulated)",
      });
      for (const l of o.lines) await repo.stock.adjust(l.item, l.qty);
      await audit(repo, sender.phone, "confirmed", p.id, "order (simulated)");
      return channel.sendText(sender.phone, t.savedOrder(o.vendor, o.totalEur, o.eta));
    }

    case "absence": {
      const who = pl.person ?? sender.name;
      // Only the type. Never a symptom, diagnosis or reason.
      await repo.entries.insert({ ...base, vendor_or_title: x.absence_kind ?? "sick", person: who, from: x.from ?? "", to: x.to ?? "", status: x.absence_kind ?? "sick" });
      await audit(repo, sender.phone, "confirmed", p.id, "absence");
      // Short 1:1 note to colleagues, only those inside WhatsApp's 24-hour window (Isa never writes first otherwise).
      const team = await listTeam(repo, c.allowedPhones);
      let notified = 0;
      let skipped = 0;
      for (const m of team) {
        if (m.phone === sender.phone || m.name === who) continue;
        if (!inWindow(m, now)) {
          skipped++;
          continue;
        }
        try {
          await channel.sendText(m.phone, t.teamAbsence(who, x.absence_kind, x.from, x.to));
          notified++;
        } catch (e) {
          skipped++;
          await audit(repo, m.phone, "send_failed", p.id, (e as Error).message);
        }
      }
      return channel.sendText(sender.phone, t.savedAbsence(notified, skipped));
    }

    case "reminder": {
      const r = pl.remind!;
      const due = zonedToDate(r.dueAt, c.timezone);
      const team = await listTeam(repo, c.allowedPhones);
      const target = team.find((m) => m.phone === r.phone);
      const willSend = !!(due && scheduler && target && inWindow(target, due));
      await repo.entries.insert({ ...base, vendor_or_title: r.text, person: r.name, due_at: r.dueAt, status: willSend ? "scheduled" : "listed (no WhatsApp, 24h rule)" });
      await audit(repo, sender.phone, "confirmed", p.id, "reminder");
      if (willSend && due) {
        scheduler!.at(due, p.id, async () => {
          // Re-check the 24-hour window at send time.
          const who = await findPerson(repo, r.phone, c.allowedPhones);
          if (!who || !inWindow(who, new Date())) return audit(repo, r.phone, "send_failed", p.id, "reminder: outside 24h window");
          await channel.sendText(r.phone, t.reminderFire(r.name, r.text));
          await audit(repo, r.phone, "reminder_sent", p.id);
        });
      }
      return channel.sendText(sender.phone, t.savedReminder(r.name, r.phone === sender.phone, r.dueAt, willSend));
    }
  }
}
