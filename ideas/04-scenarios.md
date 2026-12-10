# 04 Scenarios (acceptance stories)

These are the scripted moments of the dental prototype. Each one should work end to end in the real product. Demo setting: Isarbrook Dental, Munich, Thursday 10 Dec 2026, from 7:48.

## S1 Lena is sick tomorrow

- **Given** Lena writes in her 1:1 chat that she has a fever and won't come tomorrow (Friday).
- **Then** Isa replies warmly and tells her there is nothing else to do.
- **And** Isa posts a "Friday cover plan" card in the team group and to the owner: Mehmet → Room 1 with Dr. Brandt, Isabel → Room 2 with Dr. Weber, Tom runs prophylaxis solo in Room 3 and 2 of 6 sessions move to next week via Doctolib (patients confirm by SMS), Lena's supply order goes to Clara. Note: "Checked against chair cover, working time, Clara's Friday shift."
- **When** the owner approves
- **Then** the week plan shows Lena sick and the changes in mint with reasons, the 2 patients get SMS and confirm, the group gets "Friday's plan is live", and each affected person gets details 1:1.

## S2 Toilet paper is out

- **Given** Clara writes in the group "Toilet paper is out, soap almost empty".
- **Then** Isa checks stock (0 of 12 rolls, soap 1 of 4) and posts a Flink order card (€23.40, ~45 min).
- **When** Clara or the owner approves (under €50)
- **Then** Isa orders, tells Clara the arrival time, later confirms delivery, updates stock and files the receipt under costs.
- **When** declined → Isa confirms nothing was ordered.

## S3 Jonas is stuck in traffic

- **Given** Jonas writes 1:1 that he is 30 min late.
- **Then** Isa moves his 8:00 patient to 11:20 (patient confirms by SMS), shifts the 8:30 to 8:40, asks Mehmet to prep Room 2, informs reception, and posts a short note in the group without patient names.
- **And** no approval is asked, because the rule "Moving appointments" allows it. The card says "Handled".

## S4 Isabel's birthday

- **Given** the rules folder says Isabel's birthday is Monday.
- **Then** Isa tells the owner who has signed the card and offers to order a cake (€32, pick-up by Clara Monday 12:15).
- **And** Isa quietly nudges Jonas and Tom to sign. Isabel is not told.
- **When** approved → cake ordered, cost logged, team reminded on Monday morning.

## S5 Plan next week

- **When** the owner asks (or presses "Plan next week")
- **Then** Isa drafts 14–18 Dec from rules and known changes and posts a card "Publish to team / Change something".
- **When** published → group message, each person gets their own week 1:1.

## S6 Invoices

- Alpenmed invoice €1,284.50 matches order and delivery note → owner approves → payment scheduled within the 2% early-payment discount.
- Lechner lab €642 bills 3 crowns, Doctolib shows 2 → flagged → "Ask lab to correct" → Isa emails the lab and re-checks later; or "Approve anyway".

## S7 Phone calls

- Toothache with swelling, no fever → booked same day 11:40, SMS sent, team informed.
- Cancel Tuesday 9:00 cleaning → moved to Thursday 14:00, freed slot offered to 3 waitlist patients.
- Implant cost estimate question → call-back for Clara today before 16:00.

## S8 Free chat questions (1:1)

- "When is my next day off?" → next free day and remaining vacation days.
- "Can I swap Friday?" → who fits the shift rules.
- "How is the budget?" → spent vs budget, items waiting.
- Anything else → Isa states what it can do and asks what to do.
