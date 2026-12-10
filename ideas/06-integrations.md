# 06 Integrations

In the prototype **everything is simulated**: nothing is sent, booked or ordered. This file lists what the real product needs to connect to. Feasibility and vendor choices are open.

| System | Purpose | Direction | Priority | Status |
|---|---|---|---|---|
| WhatsApp (team group + 1:1) | Main channel with staff | read + write | Must | [OPEN] Feasibility of joining/reading an existing group via the official WhatsApp Business Platform must be verified. Consent needed. |
| Doctolib | Read schedule, move/book appointments, waitlist, check lab work vs treatments | read + write | Must | [OPEN] Is there API / partner access for this? Alternative practice management systems? |
| Telephony + voice AI | Answer the practice line, transcripts, call-backs | inbound + outbound | Must | [OPEN] Provider, number porting or forwarding, German voice quality |
| SMS | Patient confirmations, waitlist offers, recall | outbound + replies | Must | [OPEN] Provider |
| Email | Supplier/lab correspondence, invoice intake, shared inbox | read + write | Should | [OPEN] Mail provider of the practice |
| Flink | Urgent everyday items (toilet paper, soap) | order | Should | [OPEN] Business ordering possible? |
| Dental supplier(s) | Weekly order (prototype: "Alpenmed", fictional) | order | Should | [OPEN] Which suppliers, shop APIs or email orders |
| Accounting / tax advisor | Invoice and receipt export | write | Should | [OPEN] e.g. DATEV export |
| Banking / payments | Schedule approved payments | write | Later | [OPEN] Or only prepare, never execute |
| Calendars (Google, Outlook, Apple) | Sync events, .ics export | read + write | Could | Generic prototype exports .ics |
| Slack / Teams | Channel for non-dental customers | read + write | Later | Generic prototype |
| Travel booking (train, flight, hotel) | Travel feature | book after approval | Later | [OPEN] |
| Local shops (bakery) | Cake orders | order | Could | Likely manual / email |

## Principles

- Every write action to an external system follows [07-approvals-and-safety.md](07-approvals-and-safety.md).
- Patient data is read from and stays in Doctolib (or the practice system); Isa does not copy it into chats. See [08-privacy-gdpr.md](08-privacy-gdpr.md).
- Each integration should be switchable per practice. [ASSUMPTION]
