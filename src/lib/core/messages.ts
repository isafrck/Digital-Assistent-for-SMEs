// Every user-facing string Isa sends lives in this one file (CLAUDE.md).
// ISA_LANGUAGE=en (showcase, default) or de. Add a language by adding one more object of type Messages.
//
// Voice (Isa design guide): short, warm sentences like a kind colleague ("No stress, drive safely."),
// first names, NO emoji from Isa, never patient names or health details.
// Decision cards (ARCHITECTURE §12.1): title with status, short list, total, what was checked, then buttons,
// main action ("Confirm") first. WhatsApp limits: body ≤ 1024 chars, button title ≤ 20 chars, max 3 buttons.
import type { Extraction } from "../ai/schemas";
import type { OrderLine } from "./types";

export type Lang = "en" | "de";
export type Eta = "45min" | "1-2days";
type Q = (field: string) => string;
type Order = { vendor: string; lines: OrderLine[]; totalEur: number; eta: string };
type Reminder = { name: string; text: string; dueAt: string };

const first = (name: string) => name.split(" ")[0];

function fmt(locale: string) {
  const money = new Intl.NumberFormat(locale, { style: "currency", currency: "EUR" });
  const eur = (n: number | null | undefined) => (n == null ? "?" : money.format(n));
  /** "Fri 11 Dec" / "Fr., 11. Dez." (+ time) from YYYY-MM-DD[THH:mm] */
  const date = (d: string | null | undefined, at: string) => {
    if (!d) return "?";
    const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/.exec(d);
    if (!m) return d;
    const day = new Intl.DateTimeFormat(locale, { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(
      new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], 12)),
    );
    return m[4] ? `${day}${at}${m[4]}:${m[5]}` : day;
  };
  return { eur, date };
}

// --------------------------------------------------------------------------- English (showcase)
const enF = fmt("en-IE");
const enDate = (d: string | null | undefined) => enF.date(d, ", ").replace(/^([A-Za-z]{3}),/, "$1");
const enRange = (a: string | null, b: string | null) => (a && b && a !== b ? `${enDate(a)} to ${enDate(b)}` : enDate(a));
const EN_CATEGORY: Record<string, string> = {
  dental_supplies: "Dental supplies",
  lab: "Lab",
  equipment: "Equipment",
  hygiene: "Hygiene",
  office: "Office",
  cleaning: "Cleaning",
  other: "Other",
};
const EN_ABSENCE: Record<string, string> = { sick: "off sick", late: "running late", off: "off" };
const EN_ETA: Record<string, string> = { "45min": "about 45 minutes", "1-2days": "1 to 2 working days" };

const en = {
  locale: "en-IE",
  buttons: { confirm: "Confirm", change: "Change", discard: "Discard" },
  discardWords: /^\s*(discard|cancel|delete|no|nope|stop|forget it|verwerfen|nein)\s*[.!]*\s*$/i,
  greeting: /^\s*(hi|hello|hey|help|start|hallo|moin|servus)\s*[!.?]*\s*$/i,

  help:
    "Hi, I'm Isa. I can help you with:\n" +
    "• Invoices: just send me a photo\n" +
    "• Supplies that ran out: e.g. \"We're out of toilet paper\"\n" +
    "• Sick days: e.g. \"I'm sick tomorrow\"\n" +
    "• Reminders: e.g. a voice note \"Remind me at 12 to call the lab\"\n\n" +
    "I don't save anything until you confirm.",
  cannotDo: "I can't do that yet. I can help with invoices (send a photo), supplies that ran out, sick days and reminders.",
  unknownNumber: "Sorry, this number isn't set up for Isa. Please ask the practice manager.",
  unsupportedType: "I can't read that, sorry. Send me text, a photo, a PDF or a voice note.",
  unsupportedFile: "I can't read this format. A photo (JPG or PNG) or a PDF works best.",
  tooLarge: "That file is too big for me. Could you send a smaller photo?",
  error: "Something went wrong on my side, please try again.",
  refusedByModel: "Sorry, I can't help with that.",
  unknownButton: "I don't know that button.",
  notYours: "I can't find this proposal, or it belongs to someone else.",
  alreadySaved: "That's already saved.",
  notOpen: "This proposal isn't open any more. Just send me your message again.",
  expired: "This proposal has expired. Just send me your message again.",
  discarded: "All right, discarded. Nothing was saved.",
  nothingToDiscard: "There's nothing open right now that I could discard.",
  askChange: "What should I change? Just tell me, e.g. \"The total is 1,248.50\". Or write \"discard\" and I'll drop it.",
  stockNotFound: (items: string[]) => `I can't find that on the stock list (${items.join(", ")}). What exactly ran out?`,
  uncertainHint: "(?) = I'm not sure about this one, please take a quick look.",

  proposalInvoice: (x: Extraction, q: Q, transcript?: string) =>
    [
      transcript ? `I heard: "${transcript}"\n` : "",
      `*Invoice from ${x.vendor ?? "?"}${q("vendor")}: waiting for you*`,
      `• Date: ${enDate(x.date)}${q("date")}`,
      `• Category: ${EN_CATEGORY[x.category ?? "other"] ?? "Other"}${q("category")}`,
      x.description ? `• Items: ${x.description}` : "",
      `Total: *${enF.eur(x.amount_eur)}*${q("amount_eur")}${x.vat_eur != null ? ` (VAT ${enF.eur(x.vat_eur)}${q("vat_eur")})` : ""}`,
      "Checked: read from the photo. Nothing is saved until you confirm.",
    ]
      .filter(Boolean)
      .join("\n"),

  proposalOrder: (o: Order) => {
    const levels = o.lines
      .filter((l) => l.onHand != null && l.reorderLevel != null)
      .map((l) => `${l.item} ${l.onHand} of ${l.reorderLevel}`)
      .join(", ");
    return [
      "Thanks for letting me know.",
      `*Order from ${o.vendor}: waiting for you*`,
      ...o.lines.map((l) => `• ${l.item}, ${l.qty} ${l.unit} (${enF.eur(l.priceEur)} each)`),
      `Total: *${enF.eur(o.totalEur)}*, delivery in ${EN_ETA[o.eta] ?? o.eta}`,
      `Checked: stock shows ${levels}. Demo only, nothing is really ordered.`,
    ].join("\n");
  },

  proposalAbsence: (person: string, isSender: boolean, x: Extraction, q: Q) => {
    const kind = x.absence_kind ?? "sick";
    const hello = !isSender ? "" : kind === "sick" ? `Get well soon, ${first(person)}. I'll take care of the rest.` : kind === "late" ? "No stress, drive safely." : "";
    const title = kind === "sick" ? "Sick day" : kind === "late" ? "Running late" : "Day off";
    return [
      hello,
      `*${title}, ${first(person)}: waiting for you*`,
      `• ${isSender ? "You are" : `${first(person)} is`} ${EN_ABSENCE[kind]}`,
      `• When: ${enRange(x.from, x.to)}${q("from")}`,
      `Checked: only "${EN_ABSENCE[kind]}" is saved, no reasons. The team gets a short note.`,
    ]
      .filter(Boolean)
      .join("\n");
  },

  proposalReminder: (r: Reminder, isSender: boolean, q: Q, transcript?: string) =>
    [
      transcript ? `I heard: "${transcript}"\n` : "",
      `*Reminder for ${isSender ? "you" : first(r.name)}: waiting for you*`,
      `• What: ${r.text}`,
      `• When: ${enDate(r.dueAt)}${q("due_at")}`,
      "Checked: time taken from your message.",
    ]
      .filter(Boolean)
      .join("\n"),

  reminderOutsideWindow: (name: string) =>
    `Note: ${first(name)} hasn't written to me in the last 24 hours, so WhatsApp won't let me message them first. I'll only add the reminder to the list.`,

  savedInvoice: (vendor: string | null) => `Saved. ${vendor ?? "The invoice"} is now on the cost list.`,
  savedOrder: (vendor: string, total: number, eta: string) =>
    `Done, ordered from ${vendor} (demo) for ${enF.eur(total)}. Delivery in ${EN_ETA[eta] ?? eta}, and the stock list is updated.`,
  savedAbsence: (notified: number, skipped: number) =>
    "It's in." +
    (notified ? ` I let ${notified === 1 ? "one person" : `${notified} people`} on the team know.` : "") +
    (skipped ? ` I couldn't message ${skipped === 1 ? "one person" : `${skipped} people`} (WhatsApp's 24-hour rule).` : ""),
  savedReminder: (name: string, isSender: boolean, dueAt: string, willSend: boolean) =>
    willSend
      ? `Will do. ${isSender ? "I'll message you" : `I'll remind ${first(name)}`} on ${enDate(dueAt)}.`
      : "It's on the list. A WhatsApp reminder isn't possible because of the 24-hour rule, sorry.",

  teamAbsence: (person: string, kind: string | null, from: string | null, to: string | null) => {
    const word = kind === "late" ? "is running late" : kind === "off" ? "is off" : "is off sick";
    return `Quick note: ${first(person)} ${word} (${enRange(from, to)}).`;
  },
  reminderFire: (name: string, text: string) => `Hi ${first(name)}, your reminder: ${text}`,
};

export type Messages = typeof en;

// --------------------------------------------------------------------------- Deutsch
const deF = fmt("de-DE");
const deDate = (d: string | null | undefined) => deF.date(d, ", ").replace(/(\d{2}:\d{2})$/, "$1 Uhr");
const deRange = (a: string | null, b: string | null) => (a && b && a !== b ? `${deDate(a)} bis ${deDate(b)}` : deDate(a));
const DE_CATEGORY: Record<string, string> = {
  dental_supplies: "Praxisbedarf",
  lab: "Labor",
  equipment: "Geräte",
  hygiene: "Hygiene",
  office: "Büro",
  cleaning: "Reinigung",
  other: "Sonstiges",
};
const DE_ABSENCE: Record<string, string> = { sick: "krank", late: "später da", off: "frei" };
const DE_ETA: Record<string, string> = { "45min": "ca. 45 Minuten", "1-2days": "1–2 Werktagen" };

const de: Messages = {
  locale: "de-DE",
  buttons: { confirm: "Bestätigen", change: "Ändern", discard: "Verwerfen" },
  discardWords: /^\s*(verwerfen|verwirf|abbrechen|löschen|nein|stopp?|vergiss es|discard|cancel|no)\s*[.!]*\s*$/i,
  greeting: /^\s*(hi|hallo|hey|hilfe|help|start|moin|servus|grüß gott)\s*[!.?]*\s*$/i,

  help:
    "Hallo, ich bin Isa. Ich helfe dir bei:\n" +
    "• Rechnungen: schick mir einfach ein Foto\n" +
    "• Material, das fehlt: z. B. „Klopapier ist alle“\n" +
    "• Krankmeldungen: z. B. „Bin morgen krank“\n" +
    "• Erinnerungen: z. B. als Sprachnachricht „Erinnere mich um 12, das Labor anzurufen“\n\n" +
    "Ich speichere nichts, bevor du bestätigst.",
  cannotDo: "Das kann ich noch nicht. Ich helfe dir bei Rechnungen (Foto schicken), fehlendem Material, Krankmeldungen und Erinnerungen.",
  unknownNumber: "Entschuldige, diese Nummer ist für Isa nicht freigeschaltet. Bitte wende dich an die Praxisleitung.",
  unsupportedType: "Das kann ich leider nicht lesen. Schick mir Text, ein Foto, ein PDF oder eine Sprachnachricht.",
  unsupportedFile: "Dieses Format kann ich nicht lesen. Am besten ein Foto (JPG oder PNG) oder ein PDF.",
  tooLarge: "Die Datei ist mir zu groß. Magst du ein kleineres Foto schicken?",
  error: "Da ist etwas schiefgegangen, versuch es bitte nochmal.",
  refusedByModel: "Dabei kann ich leider nicht helfen.",
  unknownButton: "Mit diesem Knopf kann ich nichts anfangen.",
  notYours: "Diesen Vorschlag finde ich nicht, oder er gehört jemand anderem.",
  alreadySaved: "Ist schon gespeichert.",
  notOpen: "Dieser Vorschlag ist nicht mehr offen. Schick mir die Nachricht einfach nochmal.",
  expired: "Der Vorschlag ist abgelaufen. Schick mir die Nachricht einfach nochmal.",
  discarded: "Alles klar, verworfen. Ich habe nichts gespeichert.",
  nothingToDiscard: "Gerade ist nichts offen, das ich verwerfen könnte.",
  askChange: "Was soll ich ändern? Schreib es mir einfach, z. B. „Betrag ist 1.248,50 €“. Oder schreib „verwerfen“, dann lasse ich es.",
  stockNotFound: (items) => `Das finde ich nicht in der Lagerliste (${items.join(", ")}). Was genau fehlt?`,
  uncertainHint: "(?) = da bin ich mir nicht sicher, schau bitte kurz drauf.",

  proposalInvoice: (x, q, transcript) =>
    [
      transcript ? `Verstanden: „${transcript}“\n` : "",
      `*Rechnung von ${x.vendor ?? "?"}${q("vendor")}: wartet auf dich*`,
      `• Datum: ${deDate(x.date)}${q("date")}`,
      `• Kategorie: ${DE_CATEGORY[x.category ?? "other"] ?? "Sonstiges"}${q("category")}`,
      x.description ? `• Inhalt: ${x.description}` : "",
      `Summe: *${deF.eur(x.amount_eur)}*${q("amount_eur")}${x.vat_eur != null ? ` (MwSt. ${deF.eur(x.vat_eur)}${q("vat_eur")})` : ""}`,
      "Geprüft: vom Foto gelesen, nichts ist gespeichert, bevor du bestätigst.",
    ]
      .filter(Boolean)
      .join("\n"),

  proposalOrder: (o) => {
    const levels = o.lines
      .filter((l) => l.onHand != null && l.reorderLevel != null)
      .map((l) => `${l.item} ${l.onHand} von ${l.reorderLevel}`)
      .join(", ");
    return [
      "Danke für den Hinweis.",
      `*Bestellung bei ${o.vendor}: wartet auf dich*`,
      ...o.lines.map((l) => `• ${l.item}, ${l.qty} ${l.unit} (je ${deF.eur(l.priceEur)})`),
      `Summe: *${deF.eur(o.totalEur)}*, Lieferung in ${DE_ETA[o.eta] ?? o.eta}`,
      `Geprüft: Lager zeigt ${levels}. Demo, es wird nichts wirklich bestellt.`,
    ].join("\n");
  },

  proposalAbsence: (person, isSender, x, q) => {
    const kind = x.absence_kind ?? "sick";
    const hello = !isSender ? "" : kind === "sick" ? `Gute Besserung, ${first(person)}. Ich kümmere mich um den Rest.` : kind === "late" ? "Kein Stress, fahr vorsichtig." : "";
    const title = kind === "sick" ? "Krankmeldung" : kind === "late" ? "Verspätung" : "Frei";
    return [
      hello,
      `*${title} ${first(person)}: wartet auf dich*`,
      `• ${isSender ? "Du bist" : `${first(person)} ist`} ${DE_ABSENCE[kind]}`,
      `• Wann: ${deRange(x.from, x.to)}${q("from")}`,
      `Geprüft: gespeichert wird nur „${DE_ABSENCE[kind]}“, ohne Gründe. Das Team bekommt eine kurze Info.`,
    ]
      .filter(Boolean)
      .join("\n");
  },

  proposalReminder: (r, isSender, q, transcript) =>
    [
      transcript ? `Verstanden: „${transcript}“\n` : "",
      `*Erinnerung für ${isSender ? "dich" : first(r.name)}: wartet auf dich*`,
      `• Was: ${r.text}`,
      `• Wann: ${deDate(r.dueAt)}${q("due_at")}`,
      "Geprüft: Zeit aus deiner Nachricht übernommen.",
    ]
      .filter(Boolean)
      .join("\n"),

  reminderOutsideWindow: (name) =>
    `Hinweis: ${first(name)} hat mir in den letzten 24 Stunden nicht geschrieben. Dann darf ich per WhatsApp nicht zuerst schreiben, also trage ich die Erinnerung nur in die Liste ein.`,

  savedInvoice: (vendor) => `Gespeichert. ${vendor ?? "Die Rechnung"} steht jetzt in der Kostenliste.`,
  savedOrder: (vendor, total, eta) =>
    `Erledigt, bei ${vendor} bestellt (Demo) für ${deF.eur(total)}. Lieferung in ${DE_ETA[eta] ?? eta}, die Lagerliste ist aktualisiert.`,
  savedAbsence: (notified, skipped) =>
    "Ist eingetragen." +
    (notified ? ` Ich habe ${notified === 1 ? "eine Person" : `${notified} Leute`} im Team kurz informiert.` : "") +
    (skipped ? ` ${skipped === 1 ? "Eine Person" : `${skipped} Leute`} konnte ich nicht anschreiben (WhatsApp-24-Stunden-Regel).` : ""),
  savedReminder: (name, isSender, dueAt, willSend) =>
    willSend
      ? `Mache ich. ${isSender ? "Ich melde mich" : `Ich erinnere ${first(name)}`} ${deDate(dueAt)}.`
      : "Steht in der Liste. Eine WhatsApp-Erinnerung geht wegen der 24-Stunden-Regel leider nicht.",

  teamAbsence: (person, kind, from, to) => {
    const word = kind === "late" ? "kommt später" : kind === "off" ? "hat frei" : "ist krank";
    return `Kurze Info: ${first(person)} ${word} (${deRange(from, to)}).`;
  },
  reminderFire: (name, text) => `Hallo ${first(name)}, deine Erinnerung: ${text}`,
};

const ALL: Record<Lang, Messages> = { en, de };

export function messages(lang: Lang = "en"): Messages {
  return ALL[lang] ?? en;
}
