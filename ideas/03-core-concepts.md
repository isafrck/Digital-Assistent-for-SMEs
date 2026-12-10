# 03 Core concepts

These ideas run through every feature. Read this before any feature file.

## 1. Planned vs spontaneous

Isa handles two kinds of work, and the same rules apply to both.

| | Planned (known in advance) | Spontaneous (happens today) |
|---|---|---|
| Source | Rules folder, calendar, Doctolib schedule | A message in the group or 1:1, a phone call, a stock level, an incoming invoice |
| Examples | Weekly plan, cleaning rotation, sterilizer check every Thursday, recall calls on Tuesdays, Friday supply order, birthdays | Lena is sick tomorrow, Jonas stuck on the A9, toilet paper is out, a patient with toothache calls |
| Isa's job | Prepare, remind, publish on time | Detect, check rules, propose or act, inform the people affected |

## 2. For each person and for the whole team

Every outcome has two audiences:

- **The team** gets the short public version in the group ("Friday's plan is live").
- **Each affected person** gets their own part in their 1:1 chat ("your new room and tasks").

## 3. Rules folder

The single place for everything known in advance, grouped by category (prototype: People, Shifts, Tasks, Supplies, Money, Patients, Privacy). Each rule has a title, a plain-language description, an on/off switch, and some rules are locked "always on" (legal or safety rules). Isa checks every proposal against the active rules and says which rules it checked. Details: [features/rules-folder.md](features/rules-folder.md).

## 4. Proposals and approval cards

When Isa needs a decision, it posts a **card** in the chat (group or 1:1) and in the dashboard:

- Title, the concrete lines of the proposal, total amount if money is involved.
- A note saying which rules were checked or which rule allows it.
- Actions, typically: **Approve** / **Change something** / **Decline** (or specific ones like "Ask lab to correct").
- Status: Needs approval, Waiting for you, Done / Handled, Declined, With lab (waiting for a third party).
- After a decision the card records who decided and when ("Approved by Sophie 8:12").

"Change something" means the person tells Isa in words (text or voice) what to change, and Isa sends a revised card.

Some cards are **info only** ("Handled"): Isa acted within a rule that needs no approval and reports what it did.

## 5. Who gets asked

Isa routes each decision to the person who is allowed to make it (see approval limits). A plan affecting the team can be approved in the group or in the owner's 1:1 chat; one decision should not need to be made twice.

## 6. Isa explains itself

Every proposal or action says *why*: which rule, which data ("Stock says 0 rolls, reorder level 12"), and what it checked.

## 7. Always confirm with the outside world

When Isa changes something that affects a patient, the patient confirms (e.g. by SMS) before it counts as done. [ASSUMPTION: what happens if the patient does not confirm in time is not yet defined. OPEN.]
