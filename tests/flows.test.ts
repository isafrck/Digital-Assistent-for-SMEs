import { describe, expect, it } from "vitest";
import { intake } from "../src/lib/core/intake";
import { CLARA, LENA, NOW, STRANGER, TOM, setup } from "./helpers";

describe("flow A: invoice photo -> entry", () => {
  it("proposes, writes nothing until Confirm, then writes one entry", async () => {
    const t = setup();
    await intake(t.photo(CLARA), t.deps);
    const card = t.lastButtons(CLARA);
    expect(card.body).toContain("Invoice from Alpenmed Dentalbedarf GmbH: waiting for you");
    expect(card.body).toContain("€1,284.50");
    expect(card.buttons.map((b) => b.title)).toEqual(["Confirm", "Change", "Discard"]);
    expect(t.repo.data.entries).toHaveLength(0);

    await intake(t.tap(CLARA, card.buttons[0].id), t.deps);
    expect(t.repo.data.entries).toHaveLength(1);
    expect(t.repo.data.entries[0]).toMatchObject({ kind: "invoice", amount_eur: 1284.5, created_by: "Clara" });
    expect(t.lastText(CLARA)).toContain("Saved.");
  });

  it("drops the media buffer after extraction", async () => {
    const t = setup();
    const msg = t.photo(CLARA);
    await intake(msg, t.deps);
    // FakeChannel hands media out once; a second download must fail (nothing kept around).
    await expect(t.channel.downloadMedia((msg as { mediaId: string }).mediaId)).rejects.toThrow();
  });

  it("double tap is idempotent", async () => {
    const t = setup();
    await intake(t.photo(CLARA), t.deps);
    const confirm = t.lastButtons(CLARA).buttons[0].id;
    await intake(t.tap(CLARA, confirm), t.deps);
    await intake(t.tap(CLARA, confirm), t.deps);
    expect(t.repo.data.entries).toHaveLength(1);
    expect(t.lastText(CLARA)).toContain("already saved");
  });

  it("Change -> correction -> new proposal with the new amount", async () => {
    const t = setup();
    await intake(t.photo(CLARA), t.deps);
    const [, change] = t.lastButtons(CLARA).buttons;
    await intake(t.tap(CLARA, change.id), t.deps);
    expect(t.lastText(CLARA)).toContain("What should I change?");
    await intake(t.text(CLARA, "The total is 1,248.50"), t.deps);
    const card = t.lastButtons(CLARA);
    expect(card.body).toContain("€1,248.50");
    await intake(t.tap(CLARA, card.buttons[0].id), t.deps);
    expect(t.repo.data.entries).toHaveLength(1);
    expect(t.repo.data.entries[0].amount_eur).toBe(1248.5);
  });

  it("Change -> 'discard' writes nothing", async () => {
    const t = setup();
    await intake(t.photo(CLARA), t.deps);
    await intake(t.tap(CLARA, t.lastButtons(CLARA).buttons[1].id), t.deps);
    expect(t.lastText(CLARA)).toContain("discard");
    await intake(t.text(CLARA, "discard"), t.deps);
    expect(t.repo.data.entries).toHaveLength(0);
    expect(t.repo.data.proposals[0].status).toBe("discarded");
    expect(t.lastText(CLARA)).toContain("discarded");
  });

  it("APPROVAL_BUTTONS=2: Confirm + Change only", async () => {
    const t = setup();
    await intake(t.photo(CLARA), { ...t.deps, config: { approvalButtons: 2 } });
    expect(t.lastButtons(CLARA).buttons.map((b) => b.title)).toEqual(["Confirm", "Change"]);
  });

  it("'no' discards the open proposal; the old discard button id still works", async () => {
    const t = setup();
    await intake(t.photo(CLARA), t.deps);
    await intake(t.text(CLARA, "No"), t.deps);
    expect(t.repo.data.proposals[0].status).toBe("discarded");
    await intake(t.photo(CLARA), t.deps);
    const id = t.lastButtons(CLARA).buttons[0].id.replace(":confirm", ":discard");
    await intake(t.tap(CLARA, id), t.deps);
    expect(t.repo.data.proposals[1].status).toBe("discarded");
    expect(t.repo.data.entries).toHaveLength(0);
  });

  it("Isa's messages contain no emoji (design guide)", async () => {
    const t = setup();
    await intake(t.text(TOM, "Hi"), t.deps);
    await intake(t.photo(CLARA), t.deps);
    await intake(t.text(LENA, "Got a fever, won't make it tomorrow"), t.deps);
    await intake(t.text(CLARA, "We're out of toilet paper"), t.deps);
    await intake(t.voice(TOM), t.deps);
    const all = t.channel.sent.map((m) => (m.type === "text" ? m.text : m.body + m.buttons.map((b) => b.title).join(""))).join("\n");
    expect(all).not.toMatch(/\p{Extended_Pictographic}/u);
  });
});

describe("flow B: out of toilet paper -> simulated order", () => {
  it("builds the order from the stock tab and updates stock only after confirm", async () => {
    const t = setup();
    await intake(t.text(CLARA, "We're out of toilet paper"), t.deps);
    const card = t.lastButtons(CLARA);
    // 12 rolls x 0.65 + 3 bottles soap x 3.90 = 7.80 + 11.70 = €19.50; prices from the sheet, not the model
    expect(card.body).toContain("Order from Flink: waiting for you");
    expect(card.body).toContain("• Toilet paper, 12 rolls");
    expect(card.body).toContain("• Hand soap, 3 bottles");
    expect(card.body).toContain("Checked: stock shows Toilet paper 0 of 12");
    expect(card.body).toContain("€19.50");
    expect(t.repo.data.stock.find((s) => s.item === "Toilet paper")!.onHand).toBe(0);

    await intake(t.tap(CLARA, card.buttons[0].id), t.deps);
    expect(t.repo.data.stock.find((s) => s.item === "Toilet paper")!.onHand).toBe(12);
    expect(t.repo.data.entries[0]).toMatchObject({ kind: "order", amount_eur: 19.5, status: "ordered (simulated)" });
  });
});

describe("flow C: sick report", () => {
  it("logs only 'sick' and notes colleagues inside the 24 h window", async () => {
    const t = setup();
    // Tom wrote to Isa this morning (inside the window); Mehmet and Sophie did not.
    await intake(t.text(TOM, "Hi"), t.deps);
    await intake(t.text(LENA, "Got a fever, won't make it tomorrow"), t.deps);
    const card = t.lastButtons(LENA);
    expect(card.body).toContain("Get well soon, Lena.");
    expect(card.body).toContain("off sick");
    expect(card.body).not.toMatch(/fieber/i);

    await intake(t.tap(LENA, card.buttons[0].id), t.deps);
    const entry = t.repo.data.entries[0];
    expect(entry).toMatchObject({ kind: "absence", person: "Lena", status: "sick", from: "2026-12-11" });
    expect(JSON.stringify(entry)).not.toMatch(/fieber|fever/i);

    expect(t.lastText(TOM)).toBe("Quick note: Lena is off sick (Fri 11 Dec).");
    expect(t.channel.to("4915100000004")).toHaveLength(0); // Mehmet: outside the window, Isa never writes first
    expect(t.lastText(LENA)).toContain("one person on the team");
  });
});

describe("tone", () => {
  it("late arrival: 'No stress, drive safely.'", async () => {
    const t = setup();
    await intake(t.text(TOM, "Stuck in traffic, running 20 minutes late"), t.deps);
    expect(t.lastButtons(TOM).body).toContain("No stress, drive safely.");
  });
});

describe("flow D: voice note -> reminder", () => {
  it("transcribes, proposes, and schedules after confirm", async () => {
    const t = setup();
    await intake(t.voice(TOM), t.deps);
    const card = t.lastButtons(TOM);
    expect(card.body).toContain("I heard: \"Remind me at 12");
    expect(card.body).toContain("Reminder for you: waiting for you");
    expect(card.body).toContain("12:00");
    expect(t.scheduler.jobs).toHaveLength(0);

    await intake(t.tap(TOM, card.buttons[0].id), t.deps);
    expect(t.scheduler.jobs).toHaveLength(1);
    expect(t.scheduler.jobs[0].when.toISOString()).toBe("2026-12-10T11:00:00.000Z"); // 12:00 Berlin
    await t.scheduler.jobs[0].job();
    expect(t.lastText(TOM)).toMatch(/^Hi Tom, your reminder: /);
  });
});

describe("safety", () => {
  it("unknown number: one refusal, no AI call, nothing stored but audit", async () => {
    const t = setup();
    let aiCalls = 0;
    const ai = { extract: async () => (aiCalls++, Promise.reject(new Error("should not be called"))), transcribe: async () => "" };
    await intake(t.text(STRANGER, "Hi, I'm new"), { ...t.deps, ai });
    await intake(t.text(STRANGER, "Hi??"), { ...t.deps, ai });
    expect(aiCalls).toBe(0);
    expect(t.channel.to(STRANGER)).toHaveLength(1);
    expect(t.repo.data.proposals).toHaveLength(0);
    expect(t.repo.data.audit.filter((a) => a.action === "refused")).toHaveLength(2);
  });

  it("someone else's button is refused", async () => {
    const t = setup();
    await intake(t.photo(CLARA), t.deps);
    const confirm = t.lastButtons(CLARA).buttons[0].id;
    await intake(t.tap(TOM, confirm), t.deps);
    expect(t.repo.data.entries).toHaveLength(0);
    expect(t.lastText(TOM)).toContain("belongs to someone else");
  });

  it("expired proposal is refused", async () => {
    const t = setup();
    await intake(t.photo(CLARA), t.deps);
    const confirm = t.lastButtons(CLARA).buttons[0].id;
    const later = { ...t.deps, now: () => new Date(NOW.getTime() + 25 * 3_600_000) };
    await intake(t.tap(CLARA, confirm), later);
    expect(t.repo.data.entries).toHaveLength(0);
    expect(t.lastText(CLARA)).toContain("expired");
  });

  it("duplicate webhook delivery is handled once", async () => {
    const t = setup();
    const msg = t.text(CLARA, "We're out of toilet paper");
    await intake(msg, t.deps);
    await intake(msg, t.deps);
    expect(t.repo.data.proposals).toHaveLength(1);
  });

  it("button bodies and titles stay within WhatsApp limits (FakeChannel enforces them)", async () => {
    const t = setup();
    await intake(t.photo(CLARA), t.deps);
    await intake(t.text(CLARA, "We're out of toilet paper"), t.deps);
    expect(t.channel.sent.filter((s) => s.type === "buttons")).toHaveLength(2);
  });
});

describe("ISA_LANGUAGE=de", () => {
  it("the same flow speaks German when configured", async () => {
    const t = setup("de");
    const deps = { ...t.deps, config: { language: "de" as const } };
    await intake(t.text(CLARA, "Klopapier ist alle"), deps);
    const card = t.lastButtons(CLARA);
    expect(card.body).toContain("Bestellung bei Flink: wartet auf dich");
    expect(card.body).toContain("19,50");
    expect(card.buttons.map((b) => b.title)).toEqual(["Bestätigen", "Ändern", "Verwerfen"]);
  });
});
