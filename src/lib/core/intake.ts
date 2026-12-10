import { audit } from "./audit";
import { findPerson, listTeam } from "./allowlist";
import { decide } from "./decide";
import { cfg, nowOf, type CoreDeps } from "./deps";
import { de, DISCARD_WORDS } from "./messages.de";
import { proposalButtons } from "./buttons";
import { buildProposal, payloadOf, renderProposal, type BuildResult } from "./proposal";
import type { ExtractInput, Inbound, Person } from "./types";

// Inbound message -> (transcribe) -> extract -> proposal -> reply with buttons.
// Nothing is written to `entries` or `stock` here; that only happens in decide() after "Bestätigen".

const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const AUDIO = /^audio\//;
const GREETING = /^\s*(hi|hallo|hey|help|hilfe|start|moin|servus|grüß gott)\s*[!.?]*\s*$/i;

export async function intake(msg: Inbound, deps: CoreDeps): Promise<void> {
  const { repo, channel } = deps;
  const c = cfg(deps);

  // 1. Duplicate delivery? Meta retries webhooks. Handle each wamid once.
  if (await repo.seen.has(msg.wamid)) return;
  await repo.seen.add(msg.wamid);

  // 2. Allow-list. Unknown number: one polite refusal (per day), no AI call, only an audit line.
  const sender = await findPerson(repo, msg.from, c.allowedPhones);
  if (!sender) {
    await audit(repo, msg.from, "refused", undefined, "not on allow-list");
    const day = nowOf(deps).toISOString().slice(0, 10);
    const key = `refused:${msg.from}:${day}`;
    if (!(await repo.seen.has(key))) {
      await repo.seen.add(key);
      await channel.sendText(msg.from, de.unknownNumber).catch(() => {});
    }
    return;
  }

  const at = nowOf(deps).toISOString();
  await repo.people.touch(sender.phone, at).catch(() => {});
  sender.lastInboundAt = at;
  channel.markRead?.(msg.wamid).catch(() => {});
  await audit(repo, sender.phone, "received", undefined, msg.kind);

  try {
    if (msg.kind === "button") return await decide(msg, deps);
    await route(msg, sender, deps);
  } catch (e) {
    const err = e as Error;
    console.error({ msg: "intake failed", kind: msg.kind, error: err.name, detail: err.message.slice(0, 200) });
    await audit(repo, sender.phone, "error", undefined, `${err.name}: ${err.message}`);
    await channel.sendText(sender.phone, err.name === "ExtractionRefused" ? de.refusedByModel : de.error).catch(() => {});
  }
}

async function route(msg: Exclude<Inbound, { kind: "button" }>, sender: Person, deps: CoreDeps) {
  const { repo, channel, ai } = deps;
  const c = cfg(deps);
  const now = nowOf(deps);

  if (msg.kind === "unsupported") return channel.sendText(sender.phone, de.unsupportedType);

  const [team, stock] = await Promise.all([listTeam(repo, c.allowedPhones), repo.stock.list()]);
  const ectx = { senderName: sender.name, team: team.map((p) => p.name), stockItems: stock.map((s) => s.item), now };
  const bctx = { sender, team, stock, now, timezone: c.timezone, ttlHours: c.proposalTtlHours };

  if (msg.kind === "text") {
    // "Ändern" flow: the next text after tapping Ändern revises that proposal.
    const open = await repo.proposals.pendingFor(sender.phone);
    if (DISCARD_WORDS.test(msg.text)) {
      if (!open) return channel.sendText(sender.phone, de.nothingToDiscard);
      await repo.proposals.update(open.id, { status: "discarded", decidedAt: now.toISOString() });
      await audit(repo, sender.phone, "discarded", open.id, "by text");
      return channel.sendText(sender.phone, de.discarded);
    }
    if (open?.status === "awaiting_change") {
      const prev = payloadOf(open);
      const revised = await ai.extract({ type: "revise", previous: prev.extraction, instruction: msg.text.slice(0, 1000) }, ectx);
      revised.kind = prev.extraction.kind; // a correction never changes the kind
      // The old proposal is closed (its buttons stop working); the revision is a new proposal.
      await repo.proposals.update(open.id, { status: "discarded", decidedAt: now.toISOString() });
      await audit(repo, sender.phone, "changed", open.id, "revised");
      return propose(buildProposal(revised, { ...bctx, source: prev.source, transcript: prev.transcript }), sender, team, deps);
    }
    if (GREETING.test(msg.text)) return channel.sendText(sender.phone, de.help);
    const x = await ai.extract({ type: "text", text: msg.text.slice(0, 2000) }, ectx);
    return propose(buildProposal(x, { ...bctx, source: "text" }), sender, team, deps);
  }

  // Media: download into memory only, extract, then overwrite and drop the bytes.
  const media = await channel.downloadMedia(msg.mediaId);
  try {
    if (media.data.length > c.maxMediaBytes) return channel.sendText(sender.phone, de.tooLarge);
    const mime = (media.mime || msg.mime).split(";")[0].trim();

    if (msg.kind === "audio" || AUDIO.test(mime)) {
      const transcript = await ai.transcribe(media.data, mime);
      const x = await ai.extract({ type: "text", text: transcript }, ectx);
      return propose(buildProposal(x, { ...bctx, source: "voice", transcript }), sender, team, deps);
    }

    let input: ExtractInput;
    if (IMAGE_TYPES.has(mime)) input = { type: "image", data: media.data, mime, caption: msg.caption };
    else if (mime === "application/pdf") input = { type: "pdf", data: media.data, caption: msg.caption };
    else return channel.sendText(sender.phone, de.unsupportedFile);

    const x = await ai.extract(input, ectx);
    return propose(buildProposal(x, { ...bctx, source: msg.kind === "document" ? "document" : "photo" }), sender, team, deps);
  } finally {
    media.data.fill(0);
  }
}

async function propose(result: BuildResult, sender: Person, team: Person[], deps: CoreDeps) {
  const { repo, channel } = deps;
  if ("reply" in result) return channel.sendText(sender.phone, result.reply);
  const p = result.proposal;
  await repo.proposals.insert(p);
  await audit(repo, sender.phone, "proposed", p.id, p.kind);
  const body = renderProposal(p, { sender, team, now: nowOf(deps), timezone: cfg(deps).timezone });
  await channel.sendButtons(sender.phone, body, proposalButtons(p.id, cfg(deps).approvalButtons));
}
