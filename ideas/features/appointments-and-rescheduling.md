# Feature: Appointments and rescheduling (Doctolib)

Priority: Must. Integration notes in [../06-integrations.md](../06-integrations.md).

## User stories

- As a dentist who is late or a team that is short-staffed, I want affected patients moved without phone marathons.
- As reception, I want freed slots filled from the waitlist automatically.
- As a patient, I want to confirm or decline a new time by SMS.

## Behaviour (from prototype)

- Isa reads the day's schedule (patients per dentist, rooms, free emergency slots).
- Isa moves an appointment within the rule "Moving appointments": same day allowed if the patient confirms by SMS; moves to another day as part of an approved plan.
- Freed slots are offered to the **waitlist** first ("offered to 3 patients; first to confirm gets it").
- Recall calls / SMS for patients due for a 6-month check-up (Tuesday mornings).
- Every change is logged in the Phone view's "Latest calls and messages" (e.g. "SMS to patient · 8:00 check-up moved to 11:20 · Confirmed").
- Patient details stay in Doctolib; the team group and Isa's messages only say "a patient".

## Open

- [OPEN] Does Doctolib offer an API or partner access that allows reading and moving appointments for a practice? If not, what is the alternative (other practice software, manual confirmation by reception)?
- [OPEN] SMS provider and who pays.
- [OPEN] What if the patient does not confirm in time?
