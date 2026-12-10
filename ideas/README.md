# Isa: product spec for developers

Isa is an AI team assistant for small companies that cannot afford a human office assistant. The first use case is a **small dental practice in Munich**. This folder is the handoff from the product side (who keeps refining the clickable prototype) to the developers (who build the real product).

Status: draft v0.1, 10 Dec 2026. Written from the two HTML prototypes and the team's discussions. Nothing here is a technical decision unless it says so.

## How to read this folder

The spec is split into small files so that a person or an AI coding assistant can load only the context it needs. Start with files 01 to 03, then open the feature file you are working on.

| File | What it covers |
|---|---|
| [01-product-overview.md](01-product-overview.md) | Problem, vision, USP, target customer, scope for v1 and later |
| [02-users-roles-channels.md](02-users-roles-channels.md) | Personas, roles and permissions, WhatsApp team group, 1:1 chats, phone |
| [03-core-concepts.md](03-core-concepts.md) | Planned vs spontaneous, person vs team, rules folder, proposals and approval cards |
| [features/](features/) | One file per feature area (see list below) |
| [04-scenarios.md](04-scenarios.md) | End-to-end stories from the prototype, usable as acceptance criteria |
| [05-design-system.md](05-design-system.md) | Brand, palette, type, logo, components, tone of voice |
| [06-integrations.md](06-integrations.md) | Doctolib, WhatsApp, telephony, Flink, suppliers, calendars, email |
| [07-approvals-and-safety.md](07-approvals-and-safety.md) | What Isa may do alone and what always needs a human OK |
| [08-privacy-gdpr.md](08-privacy-gdpr.md) | Data protection notes (health data, consent, phone, retention) |
| [09-domain-entities.md](09-domain-entities.md) | Conceptual list of the things Isa works with (not a database schema) |
| [10-open-questions.md](10-open-questions.md) | Decisions the team still has to make, incl. tech stack |
| [11-prototype-reference.md](11-prototype-reference.md) | Where the prototypes live and what in them is simulated |

### Feature files

| File | Priority for dental v1 |
|---|---|
| [features/chats.md](features/chats.md) | Must |
| [features/rules-folder.md](features/rules-folder.md) | Must |
| [features/shifts-and-week-plan.md](features/shifts-and-week-plan.md) | Must |
| [features/appointments-and-rescheduling.md](features/appointments-and-rescheduling.md) | Must |
| [features/phone-answering.md](features/phone-answering.md) | Must |
| [features/supplies-and-procurement.md](features/supplies-and-procurement.md) | Must |
| [features/costs-and-invoices.md](features/costs-and-invoices.md) | Must |
| [features/birthdays-and-team-events.md](features/birthdays-and-team-events.md) | Should |
| [features/reminders-and-tasks.md](features/reminders-and-tasks.md) | Should |
| [features/voice-memo-intake.md](features/voice-memo-intake.md) | Could (from generic prototype) |
| [features/shared-inbox.md](features/shared-inbox.md) | Could (from generic prototype) |
| [features/travel.md](features/travel.md) | Later (from generic prototype) |
| [features/meetings-follow-up.md](features/meetings-follow-up.md) | Later (from generic prototype) |

Priorities are a **proposal** by the spec writer, see [10-open-questions.md](10-open-questions.md).

## Conventions

- **[ASSUMPTION]** marks something the spec writer inferred and the team has not confirmed.
- **[OPEN]** marks a question that must be answered before or during build. All of them are collected in [10-open-questions.md](10-open-questions.md).
- **Must / Should / Could / Later** is the suggested priority.
- Language: the product and all docs are in **English** (team decision, 10 Dec 2026). German UI localisation is an open question.
- Sample names (Isarbrook Dental, Dr. Sophie Brandt, Lena, Mehmet, ...) are fictional and come from the prototype.

## Glossary

| Term | Meaning |
|---|---|
| Isa | The assistant. Product and persona name. |
| Practice | The customer: one dental practice with its team. |
| Team group | The practice's existing shared WhatsApp group, which Isa reads and writes in. |
| 1:1 chat | A private chat between one team member and Isa, available 24/7. |
| Rules folder | The practice's standing rules: everything known in advance (shifts, birthdays, approval limits, recurring tasks). |
| Spontaneous event | Something that was not planned: sickness, traffic jam, supply runs out, a patient cancels. |
| Proposal / card | A structured suggestion from Isa (plan, order, invoice) that a human approves, changes or declines. |
| Owner | The practice owner (dentist). Highest approval rights. |
