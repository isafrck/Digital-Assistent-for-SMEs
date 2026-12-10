# Isa: Architecture (v0.6, hackathon MVP, dental practice)

Status: v0.6, 10 Dec 2026, 14:10. Added §12 Design, from the Isa design guide (`design/isa-design.md`, 14:05). Decisions 13:51: **1:1 chats only** (no group), **no message templates / morning briefings**, **Isa replies in German**, <50 € approval flag parked, **Daniele owns hosting and keys**. Use case confirmed: **dental practice** (spec scenarios, fictional Isarbrook Dental, Munich). **Simplified** on Daniele's decision (13:46): WhatsApp is the showcase, **no login, no roles**. People are identified only by an **allow-list of phone numbers**.
The fuller earlier version (roles, dashboard, Entra, threat table) is in `ARCHITECTURE-v0.2-full.md` next to this file: it is the "later" direction, not the MVP.

Markers: **[DECIDED]** team decision · **[GUESS]** proposal, push back freely · **[LATER]** deliberately out of the MVP.

---

## 1. What we build

One **Next.js (App Router, TypeScript)** app [DECIDED] with one important endpoint: the **WhatsApp webhook**.

A person on the allow-list sends Isa's WhatsApp number a **photo, voice note or text** → Claude turns it into a structured **proposal** → Isa replies with a short summary and **3 buttons: Bestätigen / Ändern / Verwerfen** (Confirm / Change / Discard) → on Confirm the record is written to a **Google Sheet** [DECIDED] and logged.

Showcase flows, taken from the spec's dental scenarios (`spec/04-scenarios.md`), in build order [GUESS]:

| # | Flow | Spec | Example (Isarbrook Dental, Thu 10 Dec 2026) |
|---|---|---|---|
| A | **Invoice / receipt photo → cost entry** | S6, costs-and-invoices | Clara photographs the Alpenmed invoice → "Alpenmed, €1,284.50, 10 Dec, dental supplies. Confirm?" → row in `entries` |
| B | **"Toilet paper is out" → order proposal** | S2, supplies | Clara writes it → Isa checks `stock` (0 of 12 rolls, soap 1 of 4) → "Flink order €23.40, ~45 min. Confirm?" → order row (**ordering is simulated**, no real Flink call) + stock updated |
| C | **Sick report → absence + team note** | S1 (simplified) | Lena: "fever, I won't make it tomorrow" → "Gute Besserung, Lena. Soll ich dich für Freitag, 11.12., als krank eintragen?" → absence row (only "sick", never a diagnosis) → short 1:1 note to the others on the allow-list (no cover-plan engine in MVP) |
| D | **Voice note → reminder** (stretch) | chats, reminders | Tom: 🎤 "remind me at 12 to call the lab" → task row + reminder message at 12:00 |

Out of the MVP but nice to mention in the pitch: S1's full cover plan, S3 late arrival with Doctolib moves, S7 phone answering.

Everything else in `spec/` (Doctolib, phone answering, SMS, real Flink/supplier ordering, payments, week-plan engine, rules folder, dashboard) is **[LATER]**. **Isa replies in German** [DECIDED] (code, comments, docs and sheet headers stay English). Tone and look follow the design guide, see §12. All user-facing strings live in one file, `lib/core/messages.de.ts`.

## 2. Principles that stay (security basics)

1. **Push, not pull.** Isa only sees what someone sends to its number. No mailbox, calendar or group reading.
2. **Human confirms every write.** The AI proposes; nothing is written without the Confirm button.
3. **Allow-list.** Unknown numbers get one polite refusal, no AI call, nothing stored.
4. **Data minimisation.** Photos and audio stay in memory only and are dropped after extraction. Only the confirmed fields are stored.
5. **Audit log.** Who sent what, what was proposed, who confirmed, when.
6. **Secrets in the host's secret store**, never in the repo.
7. **Test data only** for the demo (fictional Isarbrook Dental).
8. **No patient data on WhatsApp or in the sheet** (spec locked rule). Isa says "a patient", never names or health details.

---

## 3. Component diagram

```mermaid
flowchart LR
  P[Person's WhatsApp] <--> META[Meta WhatsApp Cloud API]
  META -->|webhook POST, signed| WH["/api/whatsapp/webhook<br/>(Next.js route)"]
  WH --> CORE[lib/core<br/>intake + proposals]
  CORE --> AI[Claude<br/>extract JSON]
  CORE --> STT[Speech-to-text]
  CORE --> REPO[lib/data<br/>repository]
  REPO --> SHEET[(Google Sheet)]
  CORE -->|send text + buttons,<br/>download media| META
```

`lib/core` does not import Next.js, the WhatsApp client or googleapis, so a later Teams channel or a real DB is a swap, not a rewrite.

---

## 4. Stack

| Concern | Choice | Status |
|---|---|---|
| App | Next.js (App Router), TypeScript, Node runtime for the webhook | [DECIDED] |
| Channel | WhatsApp Business **Cloud API**, plain `fetch` to the Graph API, Meta's free **test number** (max 5 recipient phones) | [DECIDED] WhatsApp; details [GUESS] |
| AI | Claude via Anthropic API (`@anthropic-ai/sdk`, `claude-sonnet-5-5`), structured output via tool schema | [GUESS] |
| Voice | Speech-to-text for WhatsApp OGG/Opus voice notes (Azure AI Speech or a Whisper endpoint) | [GUESS], stretch |
| Validation | Zod for webhook payloads, AI output and sheet rows | [GUESS] |
| Data | Google Sheets via `googleapis` + service account, behind one repository module | [DECIDED] |
| Hosting + keys | **Daniele** sets up hosting (public HTTPS) and holds all keys [DECIDED]. Locally `next dev` + ngrok / cloudflared tunnel | [DECIDED] owner; host [GUESS: Vercel] |
| Login / dashboard | **None** in the MVP. The Google Sheet is the "dashboard" for the demo | [DECIDED] |

---

## 5. Folder structure

```
src/
├─ app/api/
│  ├─ whatsapp/webhook/route.ts   # GET verify, POST events
│  └─ health/route.ts
├─ lib/
│  ├─ core/
│  │  ├─ intake.ts                # message → (transcribe) → extract → proposal → reply
│  │  ├─ proposals.ts             # create, confirm, change, discard, expire
│  │  ├─ allowlist.ts             # phone → person, or null
│  │  └─ types.ts
│  ├─ ai/
│  │  ├─ claude.ts
│  │  ├─ prompts/                 # classify.ts, extract-invoice.ts, extract-supply.ts, extract-absence.ts, extract-reminder.ts
│  │  └─ schemas.ts               # Zod schemas = tool schemas
│  ├─ speech/transcribe.ts
│  ├─ channels/
│  │  ├─ channel.ts               # interface: parseInbound, sendText, sendButtons, downloadMedia
│  │  └─ whatsapp/                # client.ts, webhook.ts (signature + dedupe), render.ts
│  ├─ data/
│  │  ├─ repository.ts            # interface used by core
│  │  ├─ sheets.ts                # Google Sheets implementation
│  │  └─ memory.ts                # in-memory, for tests and local runs without a sheet
│  └─ env.ts                      # Zod-validated env vars
scripts/seed-sheet.ts             # creates tabs + headers + Isarbrook demo data (people, stock)
.env.example                      # names only
```

---

## 6. Data model (one Google Sheet)

| Tab | Columns |
|---|---|
| `people` | phone_e164, name, role_label (text only, e.g. "Reception", "Dental assistant"; not checked), active, last_inbound_at |
| `proposals` | id, phone, kind (invoice / order / absence / reminder), status (pending / confirmed / discarded / expired), summary, payload_json, created_at, decided_at, expires_at |
| `entries` | id, kind (invoice / order / absence / reminder), date, vendor_or_title, items_json, amount_eur, vat_eur, category, person, from, to, due_at, status, proposal_id, created_by, created_at |
| `stock` | item, on_hand, reorder_level, unit, price_eur, vendor (seed: toilet paper 0/12 rolls, hand soap 1/4, gloves M, masks, sterilization pouches) |
| `audit` | at, phone, action (received / proposed / confirmed / changed / discarded / refused / send_failed), proposal_id, note |
| `wa_events` | wamid, received_at (dedupe of webhook retries) |

`people` **is** the allow-list. Alternative for the first hour: an `ALLOWED_PHONES` env var (comma-separated), then move to the sheet.

No images, no audio, no patient data in the sheet.

---

## 7. WhatsApp flow

```mermaid
sequenceDiagram
  participant P as Person
  participant M as Meta Cloud API
  participant W as /api/whatsapp/webhook
  participant C as lib/core
  participant L as Claude
  participant D as Google Sheet
  P->>M: photo / voice / text
  M->>W: POST (X-Hub-Signature-256)
  W->>W: verify signature, dedupe wamid
  W-->>M: 200 OK right away, process after
  W->>C: intake(message)
  C->>C: phone on allow-list? no → refuse + audit, stop
  opt photo or voice
    C->>M: GET media url, download (memory only)
  end
  C->>L: extract (tool schema)
  L-->>C: JSON
  C->>C: Zod validate
  C->>D: proposal (pending) + audit
  C->>M: summary + [Confirm] [Change] [Discard]
  P->>M: taps Confirm
  M->>W: button_reply "p:{id}:confirm"
  W->>C: decide(id, confirm, phone)
  C->>D: entry row, proposal confirmed, audit
  C->>M: "Gespeichert."
```

Webhook rules:

- **GET**: if `hub.verify_token` matches `WHATSAPP_VERIFY_TOKEN`, return `hub.challenge`.
- **POST**: read the **raw body** (`await req.text()`), check `X-Hub-Signature-256` = HMAC-SHA256(raw body, app secret) with a constant-time compare. Bad signature → 401.
- Answer **200 fast** and do the work after (`after()` / `waitUntil`). Meta retries and can send duplicates → dedupe on message id (`wamid`).
- A POST can carry several messages and also **status** updates (sent / delivered / read / failed). Log `failed` to audit.

Buttons:

- Interactive reply-button message: max **3 buttons**, titles ≤ 20 chars, body ≤ 1024 chars. Button id `p:{proposal_id}:{action}`.
- On a tap, re-read the proposal: it must be `pending`, not expired, and belong to the **same phone** that tapped (a simple ownership check that replaces roles).
- **Change**: Isa asks "What should I change?", and the next message from that phone revises the pending proposal.
- Pending proposals expire after 24 h [GUESS].

WhatsApp limits to know:

- **24-hour window**: Isa may only send free-form messages within 24 h of that person's last message. **No templates in the MVP** [DECIDED], so Isa never messages first outside that window: no morning briefings, reminders (flow D) are limited to within 24 h, and flow C's note to colleagues only reaches people who wrote to Isa in the last 24 h (`people.last_inbound_at`; others are skipped and audited). Demo: everyone says "Hallo" to Isa first.
- **1:1 chats only** [DECIDED]. No WhatsApp group (the API cannot join an existing one anyway).
- Media URLs from Meta are short-lived and need the access token.

---

## 8. AI

| Task | Input | Output (Zod / tool schema) |
|---|---|---|
| `classify` | text, or "image" / "audio" hint | `{kind: invoice \| supply_out \| absence \| reminder \| other}` |
| `extract_invoice` | photo / PDF | `{date, vendor, description, amount_eur, vat_eur, category, uncertain_fields[]}` |
| `extract_supply` | text | `{items: [{stock_item, note?}]}` matched against the `stock` tab; code then builds the order (quantities = reorder level − on hand, prices from the sheet), **not** the model |
| `extract_absence` | text | `{person_name, from, to, kind: sick \| late \| off}` (never a diagnosis; sender is the default person) |
| `extract_reminder` | text / transcript | `{text, due_at, for_person?}` |

Claude has **no tools that act**. Its output is data: validated by Zod, shown to the person, confirmed by them. For "other", Isa says what it can do (invoices, running-out supplies, sick reports, reminders) and asks one short question, as in spec S8.

Amounts always come from code or the sheet where possible (order totals), not from the model.

---

## 9. Security notes (MVP level)

| Risk | Mitigation |
|---|---|
| Fake webhook calls | Signature check on raw body; check `phone_number_id` is ours |
| Strangers messaging the number | Allow-list; refuse without AI call; the test number only reaches 5 registered phones anyway |
| Prompt injection in a photo ("pay €10,000") | Model can't act; schema validation; the person sees exactly what will be saved and must confirm |
| Someone confirms another person's proposal | Only the sender's phone can confirm their own proposal |
| Duplicate webhook deliveries | Dedupe on `wamid`; idempotent confirm |
| Wrong extraction | "Change" button; `uncertain_fields` shown with a "?" |
| Leaked keys | Host secret store; `.env*` in `.gitignore`; no tokens in logs |
| Personal data | Photos/audio memory-only; no patient data; phone numbers only in `people`; fictional demo data |

No login means **no web UI that shows data**. Data only appears in the person's own WhatsApp chat and in the Google Sheet (shared only with the team and the service account, never "anyone with the link").

DSGVO for after the hackathon: Meta, Anthropic, Google and the speech provider are processors (DPAs needed), WhatsApp in a healthcare workplace needs review (spec 08), and staff consent plus a privacy notice as Isa's first message.

Secrets (`.env.example`): `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_GRAPH_VERSION`, `ANTHROPIC_API_KEY`, `SPEECH_KEY`, `SPEECH_REGION`, `GOOGLE_SERVICE_ACCOUNT_JSON`, `SHEET_ID`, `ALLOWED_PHONES` (optional).

---

## 10. Work split (3 to 4 people)

| Track | What | Done when |
|---|---|---|
| **1. WhatsApp plumbing** | Meta app + test number, add 5 team phones, webhook GET/POST, signature, dedupe, send text, send buttons, download media, tunnel | "hi" from a phone gets an echo reply; a button tap reaches the server |
| **2. AI extraction** | Claude client, schemas, prompts for invoice / supply / absence / reminder, sample dental invoices (fictional Alpenmed, Lechner lab) + the scenario texts from spec 04, speech-to-text (stretch) | Sample invoice photo and "toilet paper is out" → correct JSON in unit tests |
| **3. Sheet + core** | Repository (memory + Sheets), Isarbrook seed (people, stock), `intake()`, `decide()`, order builder from stock, allow-list, audit, expiry | Flows A and B work end to end with a fake channel in a test |
| **4. Demo** (can be the same person as 3) | Demo script following spec 04 (Clara: invoice + toilet paper, Lena: sick), team phones renamed to the personas, a prompt-injection invoice, sheet view, 1 slide on security | 2-minute demo rehearsed twice |

Start: one person runs `create-next-app` and adds the folder skeleton (§5) + `.env.example`. Then tracks 1 to 3 run in parallel and meet at `intake()`.

---

## 12. Design (from the Isa design guide)

The chat is the showcase. WhatsApp renders messages itself, so in the MVP the design shows up in **three places**: Isa's profile picture and name, the **wording** of every message, and the **layout** of approval messages. A web UI is optional and only follows these tokens if someone has time.

### 12.1 What applies to the WhatsApp MVP

- **Profile:** display name "Isa", profile picture = `isa-avatar.svg` (smiling tooth on teal `#2F8F8B`) exported as a 640 × 640 PNG. Only `ideas/assets` is in the local project so far; `isa-avatar.svg` and `isa-logo.svg` are still missing.
- **Voice:** short, warm German sentences, like a kind colleague ("Kein Stress, fahr vorsichtig."). First names, "du". **No emoji in Isa's messages** (emoji only appear in what people write themselves). This replaces the earlier "light emoji" note from spec 05.
- **Privacy in chat:** never patient names or health details (same as hard rule 8, §2).
- **Approval message = decision card.** Same order as the guide's card: title with status, a short list, the total, a note on the rule or check applied, then buttons. **One clear main button first** ("Bestätigen"), then the secondary ones. Example:

```
Bestellung bei Flink: wartet auf dich
• Toilettenpapier, 12 Rollen
• Handseife, 3 Stück
Summe: 23,40 €
Geprüft: Lager zeigt 0 von 12 Rollen.
[Bestätigen]  [Ändern]  [Verwerfen]
```

Status words: "Erledigt" (done), "Wartet auf dich" (needs approval), "Passt nicht" (mismatch), "Abgelehnt" (declined).

### 12.2 Tokens (for an optional web UI, demo slides and the sheet's header colours)

| Token | Hex | Use |
|---|---|---|
| `teal` Isar teal | `#2F8F8B` | Primary, links, active, Isa's avatar |
| `teal-btn` | `#287F7B` | Button fills (accessible contrast) |
| `lagoon` Deep lagoon | `#1E3D45` | Text, navigation, dark surfaces |
| `apricot` Soft apricot | `#F4A988` | Human moments, birthdays, "needs approval" pill |
| `mint` | `#9FDCC8` | Success, "done", own chat bubbles |
| `porcelain` | `#F6FAF9` | Page background |
| `aqua` Aqua mist | `#E8F3F1` | Chat background, cards, panels |
| `coral` Coral rose | `#E06C6C` (small text `#D95F5F`) | Urgent, sick, mismatch, declined |

Fonts: **Nunito** 800 for titles (28–46 px screen, 19–24 px section), 700 for card titles and names (15–16 px); **Inter** 400 for body (15–16 px) and small text (13 px); **Fraunces italic** 500 for the subline "Your dental team assistant". Radii: 18 px cards and panels, 12 px buttons and inputs, pills fully rounded. **Every control at least 44 px tall.** Icons: rounded line icons, 1.8 px stroke, teal. Avoid beige, cream, terracotta, clinical blue-grey and cold white.

### 12.3 Conflicts with earlier decisions

| Design guide says | Decided for the MVP | Proposal |
|---|---|---|
| Isa works in the team's **WhatsApp group** and the chat "looks like a WhatsApp group" | **1:1 chats only** (13:51) | Keep 1:1. The group look only matters for an optional web UI |
| Patient details "stay in **Doctolib**" | **No integrations** in the MVP | No conflict in practice: we store no patient data at all. Doctolib stays [LATER] |
| Navigation: Chats, Week plan, Rules, Costs, Phone; week-plan grid | **No dashboard** | [LATER]. The Google Sheet is the demo's "dashboard" |
| One main button **plus a secondary one** (2 buttons) | 3 buttons (Bestätigen / Ändern / Verwerfen) | Keep 3, with Bestätigen first as the main one. Open: drop "Verwerfen" and let proposals expire instead |
| Tone examples in English | Isa replies in **German** | Translate the tone, keep the warmth |
| Emoji: none in the interface | spec 05 allowed light emoji | Design guide wins: no emoji in Isa's messages |

---

## 11. Decisions and open questions

Decided:

- Dental practice use case; the team has the 5 test phones; Daniele owns the Meta developer account, hosting and keys.
- 1:1 chats only, no group. No message templates, no morning briefings.
- Isa replies in German.
- No login, no roles, no dashboard. The <50 € approval flag is parked for later.

Open:

1. Speech-to-text provider, or skip voice (flow D) and do photo + text only?
2. Flow C: does the "Lena ist krank" note go to everyone who wrote in the last 24 h, or only to the person playing Dr. Sophie Brandt? [GUESS: everyone, 1:1]
3. `spec/` is only on Daniele's laptop: push it so the team and coding assistants can read it.
4. [LATER] Roles (spec: Owner / Reception / Staff, €50 limit), login and dashboard, templates and briefings, Teams channel, Doctolib and other integrations.
