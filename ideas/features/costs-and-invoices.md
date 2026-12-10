# Feature: Costs and invoices

Priority: Must.

## User stories

- As the owner, I want every invoice checked before I pay it, and I only want to look at the ones that need me.
- As the owner, I want to see spending against a monthly budget.

## Behaviour (from prototype)

- **KPIs**: spent this month vs budget (sample €6,500 for supplies and services), number and total waiting for OK, invoices checked by Isa and mismatches found.
- **Invoice list**: date, vendor, what, amount, status (Paid, Approved, Scheduled, Needs OK, Mismatch, Correction asked, Declined).
- **Needs your OK** panel with approval cards.
- **Invoice check**: matched against order and delivery note, and for labs against Doctolib (example: lab billed 3 crowns, Doctolib shows 2 crown fittings → flag; actions "Ask lab to correct" or "Approve anyway"; Isa emails the lab and re-checks the corrected invoice).
- **Payment timing**: Isa schedules payment to use early-payment discounts (e.g. 2% skonto, "saves €25.69").
- Receipts from small orders (Flink, cake) are filed automatically.

## Requirements

- Isa never pays on its own (locked rule). [OPEN] Does Isa trigger payments at all (bank API) or only prepare them for the owner / tax advisor?
- [OPEN] Invoice intake: email inbox, upload, photo via WhatsApp?
- [OPEN] Export to tax advisor / accounting (in Germany often DATEV).
- [OPEN] Budget categories and how the budget is set.
