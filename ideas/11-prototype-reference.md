# 11 Prototype reference

The prototypes are single-file HTML pages with fake data and scripted behaviour. They show **what** the product does and how it should feel, not how to build it. The product side keeps refining them; this spec should be updated when they change.

| Prototype | File | What it shows |
|---|---|---|
| Isa for dental practices (main) | `/prototypes/isa-dental-practice.html` | Fictional "Isarbrook Dental, Munich", 7 staff, viewed as owner Dr. Sophie Brandt on Thu 10 Dec 2026. Views: Chats, Week plan, Rules, Costs, Phone. Scenarios S1–S8 in [04-scenarios.md](04-scenarios.md). Uses the Isa design system. |
| Generic office assistant (earlier) | `/prototypes/assistant-meetings-followup.html` | Fictional "Hofmann Design Ltd", 8 people. Areas: Voice memo, Meetings & follow-up, Calendar (birthdays, present reminders, trips), Inbox, Travel. Older navy styling, **not** the current design. |

(`/prototypes/assistent-meetings-followup.html` is an older German-named copy; ignore.)

## What is simulated in the prototypes

- WhatsApp, Doctolib, Flink, SMS, email, Slack/Teams, phone calls, bookings: all simulated. Nothing is sent or ordered.
- Colleague and patient replies are scripted.
- Free-text understanding uses simple keyword matching; the real product would use a language model.
- The owner can see other people's 1:1 chats only for the demo.
- Numbers (prices, stock, invoices, budget, call counts) are samples.
- In the generic prototype, voice memo recording and AI extraction work only inside Claude's apps; travel times and prices are rough samples.

## Keeping spec and prototype in sync [ASSUMPTION]

When the prototype changes, update the matching feature file and [04-scenarios.md](04-scenarios.md), and note the date at the top of [README.md](README.md).
