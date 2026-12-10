# Feature: Rules folder

Priority: Must. Concept in [../03-core-concepts.md](../03-core-concepts.md).

## User stories

- As the owner, I write down how our practice works once, in plain language, and Isa applies it every week and in every surprise.
- As the owner, I can pause a rule or add a new one without technical help.

## Behaviour (from prototype)

- List of rule cards, filter chips by category, each card with category, title, description, on/off switch.
- Some rules are **locked "always on"** (cannot be switched off): working-time law, money approval limits, patient-data privacy.
- **Add rule**: free text + category. Prototype note: "Isa applies it from next week".
- The Supplies rule shows **stock levels** with current / minimum and a meter that turns coral when below minimum.

## Example rules (sample practice)

| Category | Rule | Content |
|---|---|---|
| People | Birthdays | Remind team 7 days before. Card at reception, cake up to €40 after approval. |
| People | Vacation and days off | Max 2 people off at the same time. Each day ≥ 1 dentist and ≥ 2 assistants. |
| Shifts | Chair cover | Each treating dentist needs one assistant. Prophylaxis can run solo. |
| Shifts | Working time (locked) | Max 10 h a day, 11 h rest between shifts (German Working Hours Act, ArbZG). |
| Tasks | Room cleaning rotation | Weekly: Mehmet → Isabel → Lena → Tom. |
| Tasks | Sterilizer check | Every Thursday by the person on rotation, logged for quality management. |
| Tasks | Recall calls | Tuesday mornings: patients due for 6-month check-up get a call or SMS. |
| Supplies | Reorder levels | Weekly order Friday 10:00 with main supplier. Urgent everyday items via Flink (~1 h). |
| Money (locked) | Approval limits | Isa never pays on its own. Under €50: owner or reception. €50+: owner only. Invoices checked against order and delivery note first. |
| Patients | Phone answering | Isa answers when reception is busy, at lunch, after hours. Pain with swelling or fever → same-day slot. |
| Patients | Moving appointments | Isa may move an appointment on the same day if the patient confirms by SMS. Freed slots go to the waitlist first. |
| Privacy (locked) | Patient data stays in Doctolib | No patient names or health details in WhatsApp. Team agreed to Isa reading the group. |

## Requirements

- Rules are written in plain language by the practice. [OPEN] How free-text rules become something Isa can check reliably (structured fields vs. AI interpretation vs. both) is a technical decision for the dev team.
- Every proposal lists which rules it was checked against.
- A rule change is logged (who, when). [ASSUMPTION]
- Templates: a new practice should start with a sensible default set (like the table above). [ASSUMPTION]

## Open

- [OPEN] When does a new rule take effect (immediately vs next week)?
- [OPEN] What happens when rules conflict, or no valid plan exists? (Proposed: Isa explains the conflict and asks the owner.)
