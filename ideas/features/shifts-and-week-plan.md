# Feature: Shifts and week plan

Priority: Must.

## User stories

- As the owner, I get next week's plan drafted from the rules and approve it with one tap.
- As an assistant, I report sick in my chat and don't have to organise my own cover.
- As a team member, I can ask for time off or a swap and Isa checks if it works.

## Week plan view (from prototype)

- Grid: team members (name + role) × Mon–Fri. Each cell: working hours, room, optional task, optional "why" note.
- Today's column highlighted. Changes since Monday highlighted in **mint** with a reason ("Covers Lena", "Late, traffic · 1 patient moved"). Sick cells in coral, off/training cells muted.
- Side panels: **Tasks this week** (task, day, owner) and **Coming up** (birthdays, quality checks, half days, team events).
- Button **Plan next week**.

## Flows

### Sick report (spontaneous, person → team)

1. Lena writes in her 1:1: "fever, I won't make it tomorrow".
2. Isa replies with care, tells her there is nothing to do (in Germany the doctor sends the sick note electronically, eAU) [ASSUMPTION: confirm practice process].
3. Isa drafts a **cover plan**: who moves to which room, which sessions move to another day via Doctolib (patients confirm by SMS), who takes over Lena's tasks.
4. Checked against chair cover, working time, others' shifts. Card posted in the team group and to the owner's 1:1.
5. Owner approves → week plan updates, affected staff get their new rooms/tasks 1:1, patients get SMS, team gets "Friday's plan is live".

### Late arrival (spontaneous)

Jonas: "stuck on the A9, 30 min late" → Isa moves his first patient (patient confirms by SMS), shifts the next start, tells reception and his assistant, posts a short note in the group. No approval needed because the rule "Moving appointments" allows it. Info card "Handled".

### Time off request

Lena (1:1): "Can I leave at 15:00 on Wednesday next week?" → Isa finds cover that fits the rules, gets the colleague's agreement [ASSUMPTION: how agreement is obtained is OPEN], confirms, and puts it in next week's plan.

### Plan next week (planned)

Isa drafts the week from rules + known changes (rotation moves on, who is back, half days with phone cover by Isa, quality checks, birthday coffee). Card "Publish to team" / "Change something". On publish, everyone gets their own week in their 1:1.

## Requirements

- Hard constraints: chair cover, working-time law, vacation limits, minimum staffing per day.
- Plan changes are versioned with reason and approver. [ASSUMPTION]
- [OPEN] Source of truth for shifts: Isa's own plan, or an existing shift tool the practice uses?
- [OPEN] Are working hours, overtime and vacation balances tracked by Isa or another system (payroll)?
