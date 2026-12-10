# Feature: Chats (team group and 1:1)

Priority: Must. Channels are described in [../02-users-roles-channels.md](../02-users-roles-channels.md).

## User stories

- As a team member, I can write to Isa in my own chat at any time and get a helpful answer.
- As the team, we keep using our WhatsApp group; Isa reads along and helps when something comes up.
- As the owner, I get one morning briefing and see decisions waiting for me.

## Behaviour (from prototype)

- **Morning briefing in the group** (e.g. 7:32): number of patients today, free emergency slots, today's recurring task and who does it.
- **Morning briefing per person** in the 1:1: own patients and room, own tasks; for the owner also open approvals, flagged invoices and upcoming birthdays.
- **Small requests in the group**: "Isa can you remind me at 12 to call the lab?" → "Sure Tom, reminder set for 12:00."
- **Detecting events in the group**: Clara writes "Toilet paper is out" → Isa checks stock and proposes a Flink order.
- **Announcing changes** in the group, with details sent 1:1 to the affected people.
- **Cards** (proposals) appear inline in the chat with action buttons. [OPEN] WhatsApp supports only limited interactive buttons; how approvals work inside WhatsApp vs the dashboard must be decided.
- **Answers to common questions** in the 1:1, examples from prototype: next free day and remaining vacation days, who could swap a shift, budget status, open approvals.
- **Typing indicator** and quick replies make Isa feel present.
- Unread badges per chat in the dashboard.

## Rules

- No patient names or health details in the group.
- Isa addresses people by first name, is brief and friendly (see tone in [../05-design-system.md](../05-design-system.md)).
- When unsure what someone means, Isa asks one short question instead of guessing (e.g. "Who is sick, and from when?").

## Open

- [OPEN] Language understanding: which messages in a busy group should Isa react to, and when should it stay silent?
- [OPEN] Voice messages in WhatsApp: should Isa transcribe them?
