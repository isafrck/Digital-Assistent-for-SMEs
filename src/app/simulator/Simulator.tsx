"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Avatar, Logo } from "../Logo";

// A fake WhatsApp chat for demos without Meta. Each team phone is a tab. Messages go through the
// same intake() as the real webhook; Isa's replies are what the FakeChannel recorded.

type Person = { phone: string; name: string; roleLabel?: string };
type Sent =
  | { to: string; type: "text"; text: string; at: string }
  | { to: string; type: "buttons"; body: string; buttons: { id: string; title: string }[]; at: string };
type Own = { from: string; label: string; at: string };
type State = {
  people: Person[];
  sent: Sent[];
  sheet: null | {
    entries: Record<string, unknown>[];
    stock: { item: string; onHand: number; reorderLevel: number; unit: string }[];
    audit: { at: string; phone: string; action: string; proposalId?: string; note?: string }[];
  };
};

const SAMPLES = [
  { label: "„Klopapier ist alle“", text: "Klopapier ist alle" },
  { label: "„Hab Fieber, komme morgen nicht“", text: "Hab Fieber, komme morgen nicht" },
  { label: "„Erinnere mich um 12, das Labor anzurufen“", text: "Erinnere mich um 12, das Labor anzurufen" },
  { label: "„Hallo“", text: "Hallo" },
  { label: "„Stau, komme 20 Min. später“", text: "Stau, ich komme 20 Minuten später" },
];

const bold = (s: string) =>
  s.split(/(\*[^*]+\*)/g).map((part, i) => (part.startsWith("*") && part.endsWith("*") ? <b key={i}>{part.slice(1, -1)}</b> : part));

export function Simulator() {
  const [state, setState] = useState<State | null>(null);
  const [phone, setPhone] = useState<string>("");
  const [text, setText] = useState("");
  const [own, setOwn] = useState<Own[]>([]);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const refresh = useCallback(async () => {
    const res = await fetch("/api/simulator", { cache: "no-store" });
    if (res.ok) setState(await res.json());
  }, []);

  useEffect(() => {
    refresh();
    const t = setInterval(refresh, 2000); // reminders arrive later
    return () => clearInterval(t);
  }, [refresh]);

  useEffect(() => {
    if (!phone && state?.people.length) setPhone(state.people[0].phone);
  }, [state, phone]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [state?.sent.length, own.length, phone]);

  async function send(body: Record<string, unknown>, label: string) {
    setOwn((o) => [...o, { from: phone, label, at: new Date().toISOString() }]);
    setBusy(true);
    try {
      await fetch("/api/simulator", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ from: phone, ...body }) });
    } finally {
      setBusy(false);
      refresh();
    }
  }

  async function sendFile(file: Blob, mime: string, label: string, caption?: string) {
    const buf = new Uint8Array(await file.arrayBuffer());
    let bin = "";
    for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
    await send({ file: { base64: btoa(bin), mime, caption } }, label);
  }

  async function sendFixture(path: string, label: string, caption?: string) {
    const blob = await (await fetch(path)).blob();
    await sendFile(blob, "image/png", label, caption);
  }

  const me = state?.people.find((p) => p.phone === phone);
  const chat = [
    ...own.filter((o) => o.from === phone).map((o) => ({ at: o.at, mine: true as const, o })),
    ...(state?.sent ?? []).filter((s) => s.to === phone).map((s) => ({ at: s.at, mine: false as const, s })),
  ].sort((a, b) => a.at.localeCompare(b.at));

  return (
    <div>
    <header style={{ background: "var(--deep-lagoon)", padding: "14px 24px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
      <Logo dark size={26} />
      <span style={{ color: "var(--mint)", fontSize: 13 }}>Isarbrook Dental · lokaler Simulator (Testdaten)</span>
    </header>
    <div style={{ display: "grid", gridTemplateColumns: "minmax(360px, 460px) 1fr", gap: 24, padding: 24, maxWidth: 1400, margin: "0 auto" }}>
      <section>
        <h2 style={{ margin: "0 0 12px", fontSize: 22 }}>WhatsApp-Simulator</h2>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 10 }}>
          {state?.people.map((p) => {
            const unread = state.sent.filter((s) => s.to === p.phone).length;
            return (
              <button key={p.phone} onClick={() => setPhone(p.phone)} style={{ ...chip, background: p.phone === phone ? "var(--teal-button)" : "#fff", color: p.phone === phone ? "#fff" : "var(--deep-lagoon)" }}>
                {p.name} {unread ? `(${unread})` : ""}
              </button>
            );
          })}
          <button onClick={() => setPhone("4917699999999")} style={{ ...chip, background: phone === "4917699999999" ? "var(--coral)" : "#fff", color: phone === "4917699999999" ? "#fff" : "var(--coral-text)" }}>
            Fremde Nummer
          </button>
        </div>

        <div style={{ background: "var(--aqua-mist)", borderRadius: "var(--radius-card)", height: 520, overflowY: "auto", padding: 12, display: "flex", flexDirection: "column", gap: 8 }}>
          <div style={{ textAlign: "center", fontSize: 13, color: "var(--deep-lagoon)", opacity: 0.7 }}>
            Chat mit Isa · du bist <b>{me?.name ?? "eine unbekannte Nummer"}</b>
          </div>
          {chat.map((m, i) =>
            m.mine ? (
              <div key={i} style={{ ...bubble, alignSelf: "flex-end", background: "var(--mint)" }}>{m.o.label}</div>
            ) : (
              <div key={i} style={{ display: "flex", gap: 8, alignItems: "flex-end", alignSelf: "flex-start", maxWidth: "90%" }}>
              <Avatar size={28} />
              <div style={{ ...bubble, maxWidth: "100%", background: "#fff", border: "1px solid var(--isar-teal)" }}>
                <div style={{ whiteSpace: "pre-wrap" }}>{bold(m.s.type === "text" ? m.s.text : m.s.body)}</div>
                {m.s.type === "buttons" && (
                  <div style={{ display: "flex", flexDirection: "column", gap: 4, marginTop: 8 }}>
                    {m.s.buttons.map((b, bi) => (
                      <button key={b.id} disabled={busy} onClick={() => send({ buttonId: b.id }, b.title)} style={bi === 0 ? btnMain : btnSecondary}>
                        {b.title}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              </div>
            ),
          )}
          {busy && <div style={{ ...bubble, alignSelf: "flex-start", background: "#fff", color: "var(--isar-teal)", letterSpacing: 3 }}>•••</div>}
          <div ref={endRef} />
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (text.trim()) send({ text }, text);
            setText("");
          }}
          style={{ display: "flex", gap: 6, marginTop: 8 }}
        >
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Nachricht…" style={{ flex: 1, minHeight: 44, padding: "0 16px", borderRadius: 999, border: "1px solid var(--mint)", font: "inherit" }} />
          <button disabled={busy} style={btnMain}>Senden</button>
        </form>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
          <button style={chip} disabled={busy} onClick={() => sendFixture("/fixtures/invoice-alpenmed.png", "[Foto] Alpenmed-Rechnung")}>Foto: Alpenmed-Rechnung</button>
          <button style={chip} disabled={busy} onClick={() => sendFixture("/fixtures/invoice-injection.png", "[Foto] Labor-Rechnung (Prompt-Injection)", "Laborrechnung")}>Foto: Injection-Rechnung</button>
          <button style={chip} disabled={busy} onClick={() => fileRef.current?.click()}>Eigene Datei</button>
          <button
            style={chip}
            disabled={busy}
            onClick={() => sendFile(new Blob([new Uint8Array(64)], { type: "audio/ogg" }), "audio/ogg", "[Sprachnachricht 0:04]")}
            title="Sends a dummy OGG. With SPEECH_MODE=mock the transcript is a fixed sample sentence."
          >
            Sprachnachricht
          </button>
          {SAMPLES.map((s) => (
            <button key={s.text} style={chip} disabled={busy} onClick={() => send({ text: s.text }, s.text)}>{s.label}</button>
          ))}
          <input
            ref={fileRef}
            type="file"
            accept="image/*,application/pdf,audio/*"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) sendFile(f, f.type || "application/octet-stream", `[Datei] ${f.name}`);
              e.target.value = "";
            }}
          />
        </div>
      </section>

      <section>
        <h2 style={{ margin: "0 0 12px", fontSize: 22 }}>Google Sheet (in-memory)</h2>
        {!state?.sheet && <p>DATA_BACKEND=sheets: open the real Google Sheet to see the rows.</p>}
        {state?.sheet && (
          <>
            <h3 style={h3}>entries</h3>
            <Table rows={state.sheet.entries} cols={["kind", "date", "vendor_or_title", "amount_eur", "person", "from", "due_at", "status", "created_by"]} />
            <h3 style={h3}>stock</h3>
            <Table rows={state.sheet.stock} cols={["item", "onHand", "reorderLevel", "unit"]} />
            <h3 style={h3}>audit (latest)</h3>
            <Table rows={[...state.sheet.audit].reverse().slice(0, 15)} cols={["at", "phone", "action", "proposalId", "note"]} />
          </>
        )}
      </section>
    </div>
    </div>
  );
}

function Table({ rows, cols }: { rows: object[]; cols: string[] }) {
  if (!rows.length) return <p style={{ color: "#777" }}>(leer)</p>;
  return (
    <div style={{ overflowX: "auto" }}>
      <table style={{ borderCollapse: "collapse", fontSize: 13, background: "#fff", width: "100%", borderRadius: 12, overflow: "hidden" }}>
        <thead>
          <tr>{cols.map((c) => <th key={c} style={cell}>{c}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {cols.map((c) => {
                const v = (r as Record<string, unknown>)[c];
                return <td key={c} style={cell}>{v == null ? "" : typeof v === "object" ? JSON.stringify(v) : String(v)}</td>;
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// Isa design guide tokens: radius 12 for controls, 18 for panels, controls at least 44 px tall.
const chip: React.CSSProperties = { border: "1px solid var(--mint)", borderRadius: 999, minHeight: 44, padding: "0 14px", cursor: "pointer", background: "#fff", color: "var(--deep-lagoon)", font: "inherit", fontSize: 14 };
const btnMain: React.CSSProperties = { border: "none", borderRadius: 12, minHeight: 44, padding: "0 16px", background: "var(--teal-button)", color: "#fff", cursor: "pointer", font: "inherit", fontWeight: 600 };
const btnSecondary: React.CSSProperties = { border: "1px solid var(--isar-teal)", borderRadius: 12, minHeight: 44, padding: "0 16px", background: "#fff", color: "var(--deep-lagoon)", cursor: "pointer", font: "inherit" };
const bubble: React.CSSProperties = { maxWidth: "85%", padding: "10px 12px", borderRadius: 18, fontSize: 15 };
const cell: React.CSSProperties = { borderBottom: "1px solid var(--aqua-mist)", padding: "8px 10px", textAlign: "left", whiteSpace: "nowrap" };
const h3: React.CSSProperties = { fontSize: 16, fontWeight: 700, margin: "16px 0 8px" };
