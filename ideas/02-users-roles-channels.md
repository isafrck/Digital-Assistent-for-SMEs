# 02 Users, roles and channels

## Personas (from the dental prototype)

| Persona | Example | What they need from Isa |
|---|---|---|
| Practice owner, dentist | Dr. Sophie Brandt | Daily briefing, decisions on plans and money, fewer interruptions |
| Employed dentist | Dr. Jonas Weber | Own day plan, quick help when late, patients moved without hassle |
| Dental assistants | Lena, Mehmet, Isabel | Own shifts and tasks, ask for time off, swap shifts, report sickness |
| Prophylaxis | Tom | Own sessions, reminders (e.g. "call the lab at 12") |
| Reception | Clara | Phone relief, call-backs, supply orders, small approvals, invoices |
| Patients (external) | callers | Get through on the phone, book or move appointments, get triaged |
| Suppliers and labs (external) | Alpenmed, Lechner lab | Orders, invoices, corrections |

## Roles and permissions [ASSUMPTION, based on prototype rules]

| Role | Can do |
|---|---|
| Owner | Everything. Approves money of any amount, publishes plans, edits all rules, sees all costs. |
| Reception / office | Approves money under the small-amount limit (prototype: under €50), handles call-backs, manages supplies. |
| Staff | Chats with Isa, sees own plan and tasks, requests time off or swaps, reports sickness. Cannot approve money. |
| Isa | Acts within the rules; may do some things alone (see [07-approvals-and-safety.md](07-approvals-and-safety.md)). |

[OPEN] Can there be more than one owner or a practice manager role? Who may edit which rules?

## Channels

### 1. Team WhatsApp group

- The practice's **existing** shared WhatsApp group. Isa is a member.
- Isa reads along and posts: morning briefing, announcements of changes ("Dr. Weber is 30 min late"), proposals that need a decision, confirmations.
- No patient names or health details are ever posted here (only "a patient"). Details stay in Doctolib.
- Reading the group requires the team's documented consent (GDPR).
- [OPEN] Technical feasibility: whether and how an assistant can read and post in an existing WhatsApp group through the official WhatsApp Business Platform must be verified. Fallbacks to discuss: a group created by Isa's business number, or a different messenger. See [06-integrations.md](06-integrations.md).

### 2. 1:1 chat with Isa

- Every employee can message Isa privately, 24/7.
- Used for: personal day plan, sick reports, time-off and swap requests, personal reminders, and for the owner: decisions and approvals.
- Each person sees only their own 1:1 chat. (The prototype shows Lena's and Jonas's chats only for the demo.)
- Input by text; voice should be possible ("tell Isa what to change, by text or voice").

### 3. Phone line

- Isa answers the practice phone when reception is busy, at lunch and after hours.
- See [features/phone-answering.md](features/phone-answering.md).

### 4. Web dashboard [ASSUMPTION]

The prototype is a web app with views Chats, Week plan, Rules, Costs, Phone, seen as the owner. We assume the real product has such a dashboard for owner and reception, while most staff use only WhatsApp. [OPEN] Confirm, and decide if staff get a mobile app or dashboard access.

### 5. SMS and email (outbound)

- SMS to patients to confirm moved appointments and waitlist offers.
- Email to suppliers and labs (e.g. ask for a corrected invoice).
