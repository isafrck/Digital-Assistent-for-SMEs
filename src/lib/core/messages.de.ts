// Every German string Isa sends lives here (CLAUDE.md).
// Voice (Isa design guide, 10 Dec): short, warm sentences like a kind colleague ("Kein Stress, fahr vorsichtig."),
// informal "du", first names, NO emoji from Isa, no patient names or health details.
// Approval cards: one clear main action plus one secondary action.
// WhatsApp limits: body ≤ 1024 chars, button title ≤ 20 chars, max 3 buttons.
import type { Extraction } from "../ai/schemas";
import type { OrderLine } from "./types";

const eurFmt = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" });
export const eur = (n: number | null | undefined) => (n == null ? "?" : eurFmt.format(n));

/** "Fr., 11. Dez." or "Do., 10. Dez., 12:00 Uhr" from YYYY-MM-DD[THH:mm]. */
export function dateDe(d: string | null | undefined): string {
  if (!d) return "?";
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/.exec(d);
  if (!m) return d;
  const date = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], 12));
  const day = new Intl.DateTimeFormat("de-DE", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(date);
  return m[4] ? `${day}, ${m[4]}:${m[5]} Uhr` : day;
}

const range = (from: string | null, to: string | null) => (from && to && from !== to ? `${dateDe(from)} bis ${dateDe(to)}` : dateDe(from));
const first = (name: string) => name.split(" ")[0];

const CATEGORY: Record<string, string> = {
  dental_supplies: "Praxisbedarf",
  lab: "Labor",
  equipment: "Geräte",
  hygiene: "Hygiene",
  office: "Büro",
  cleaning: "Reinigung",
  other: "Sonstiges",
};

const ABSENCE: Record<string, string> = { sick: "krank", late: "später da", off: "frei" };

/** Words that discard the open proposal when typed instead of tapping a button. */
export const DISCARD_WORDS = /^\s*(verwerfen|verwirf|abbrechen|löschen|lösch das|nein|stopp?|vergiss es)\s*[.!]*\s*$/i;

export const de = {
  // "Bestätigen" is always the first (main) button. 2 or 3 buttons: see core/buttons.ts.
  buttons: { confirm: "Bestätigen", change: "Ändern", discard: "Verwerfen" },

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
  stockNotFound: (items: string[]) => `Das finde ich nicht in der Lagerliste (${items.join(", ")}). Was genau fehlt?`,
  uncertainHint: "(?) = da bin ich mir nicht sicher, schau bitte kurz drauf.",

  // Decision cards (ARCHITECTURE §12.1): title with status, short list, total, what was checked, then buttons.
  status: { waiting: "wartet auf dich", done: "Erledigt", mismatch: "Passt nicht", declined: "Abgelehnt" },

  proposalInvoice: (x: Extraction, q: (f: string) => string, transcript?: string) =>
    [
      transcript ? `Verstanden: „${transcript}“\n` : "",
      `*Rechnung von ${x.vendor ?? "?"}${q("vendor")}: wartet auf dich*`,
      `• Datum: ${dateDe(x.date)}${q("date")}`,
      `• Kategorie: ${CATEGORY[x.category ?? "other"] ?? "Sonstiges"}${q("category")}`,
      x.description ? `• Inhalt: ${x.description}` : "",
      `Summe: *${eur(x.amount_eur)}*${q("amount_eur")}${x.vat_eur != null ? ` (MwSt. ${eur(x.vat_eur)}${q("vat_eur")})` : ""}`,
      "Geprüft: vom Foto gelesen, nichts ist gespeichert, bevor du bestätigst.",
    ]
      .filter(Boolean)
      .join("\n"),

  proposalOrder: (o: { vendor: string; lines: OrderLine[]; totalEur: number; eta: string }) => {
    const checked = o.lines
      .filter((l) => l.onHand != null && l.reorderLevel != null)
      .map((l) => `${l.item} ${l.onHand} von ${l.reorderLevel}`)
      .join(", ");
    return [
      "Danke für den Hinweis.",
      `*Bestellung bei ${o.vendor}: wartet auf dich*`,
      ...o.lines.map((l) => `• ${l.item}, ${l.qty} ${l.unit} (je ${eur(l.priceEur)})`),
      `Summe: *${eur(o.totalEur)}*, Lieferung in ca. ${o.eta}`,
      `Geprüft: Lager zeigt ${checked}. Demo, es wird nichts wirklich bestellt.`,
    ].join("\n");
  },

  proposalAbsence: (person: string, isSender: boolean, x: Extraction, q: (f: string) => string) => {
    const kind = x.absence_kind ?? "sick";
    const greeting = !isSender
      ? ""
      : kind === "sick"
        ? `Gute Besserung, ${first(person)}. Ich kümmere mich um den Rest.`
        : kind === "late"
          ? "Kein Stress, fahr vorsichtig."
          : "";
    const title = kind === "sick" ? "Krankmeldung" : kind === "late" ? "Verspätung" : "Frei";
    return [
      greeting,
      `*${title} ${first(person)}: wartet auf dich*`,
      `• ${first(person)} ist ${ABSENCE[kind]}`,
      `• Wann: ${range(x.from, x.to)}${q("from")}`,
      "Geprüft: gespeichert wird nur „" + ABSENCE[kind] + "“, ohne Gründe. Das Team bekommt eine kurze Info.",
    ]
      .filter(Boolean)
      .join("\n");
  },

  proposalReminder: (r: { name: string; text: string; dueAt: string }, isSender: boolean, q: (f: string) => string, transcript?: string) =>
    [
      transcript ? `Verstanden: „${transcript}“\n` : "",
      `*Erinnerung für ${isSender ? "dich" : first(r.name)}: wartet auf dich*`,
      `• Was: ${r.text}`,
      `• Wann: ${dateDe(r.dueAt)}${q("due_at")}`,
      "Geprüft: Zeit aus deiner Nachricht übernommen.",
    ]
      .filter(Boolean)
      .join("\n"),

  reminderOutsideWindow: (name: string) =>
    `Hinweis: ${first(name)} hat mir in den letzten 24 Stunden nicht geschrieben. Dann darf ich per WhatsApp nicht zuerst schreiben, also trage ich die Erinnerung nur in die Liste ein.`,

  savedInvoice: (vendor: string | null) => `Gespeichert. ${vendor ?? "Die Rechnung"} steht jetzt in der Kostenliste.`,
  savedOrder: (vendor: string, total: number, eta: string) =>
    `Erledigt, bei ${vendor} bestellt (Demo) für ${eur(total)}. Lieferung in ca. ${eta}, die Lagerliste ist aktualisiert.`,
  savedAbsence: (notified: number, skipped: number) =>
    "Ist eingetragen." +
    (notified ? ` Ich habe ${notified === 1 ? "eine Person" : `${notified} Leute`} im Team kurz informiert.` : "") +
    (skipped ? ` ${skipped === 1 ? "Eine Person" : `${skipped} Leute`} konnte ich nicht anschreiben (WhatsApp-24-Stunden-Regel).` : ""),
  savedReminder: (name: string, isSender: boolean, dueAt: string, willSend: boolean) =>
    willSend
      ? `Mache ich. ${isSender ? "Ich melde mich" : `Ich erinnere ${first(name)}`} ${dateDe(dueAt)}.`
      : "Steht in der Liste. Eine WhatsApp-Erinnerung geht wegen der 24-Stunden-Regel leider nicht.",

  teamAbsence: (person: string, kind: string | null, from: string | null, to: string | null) => {
    const word = kind === "late" ? "kommt später" : kind === "off" ? "hat frei" : "ist krank";
    return `Kurze Info: ${first(person)} ${word} (${range(from, to)}).`;
  },
  reminderFire: (name: string, text: string) => `Hallo ${first(name)}, deine Erinnerung: ${text}`,
};
