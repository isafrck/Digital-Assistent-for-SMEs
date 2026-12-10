# Feature: Phone answering

Priority: Must (dental). Lisa's original idea: auto-answer the phone.

## User stories

- As reception, I want Isa to take calls when I'm busy at the desk, at lunch and after hours.
- As a patient in pain, I want to be seen today.
- As a patient with a complex question, I want a call-back from the right person.

## Behaviour (from prototype)

Isa greets: "Isarbrook Dental, this is Isa, the practice's digital assistant. How can I help?" (it always says it is a digital assistant).

Three sample call types:

| Call | Isa does | Outcome |
|---|---|---|
| Toothache | Triage questions (swelling? fever?). Pain with swelling or fever → same-day slot. Books it, sends SMS with address. Safety line: if swelling grows or fever, call 112. | Booked in Doctolib, team informed ("a pain patient is booked at 11:40") |
| Reschedule / cancel | Offers a new slot, confirms by SMS | Moved; freed slot offered to waitlist |
| Insurance / cost estimate | Does not answer itself; offers a call-back | Call-back task for reception with deadline |

Also: answers simple questions (opening hours on 24 Dec), takes messages from labs ("crown is ready" → note to the dentist).

### Phone view (dashboard)

- KPIs: calls today, solved by Isa, open call-backs.
- **Call-backs** list with checkbox, who, owner, due time.
- **Latest calls and messages**: time, caller type, topic, outcome, status (Solved / Handed over).
- Live transcript panel while a call is running.

## Requirements

- Clear hand-off rules: medical advice, insurance and costs, complaints → human.
- Emergency guidance must be correct and reviewed by the practice. [OPEN] Medical triage rules need sign-off by the dentist.
- [OPEN] Telephony provider, voice model, German language and accents, call recording and consent (see [../08-privacy-gdpr.md](../08-privacy-gdpr.md)).
- [OPEN] Isa only answers in defined situations (busy, lunch, after hours): how is "busy" detected?
