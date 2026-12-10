# 09 Domain entities (conceptual)

This is a **vocabulary**, not a database design. It lists the things Isa works with, as seen in the prototypes, so that everyone uses the same names. How they are stored is up to the dev team.

| Entity | Key attributes seen in the prototype |
|---|---|
| Practice | name, city, phone number, budget per month |
| Person (team member) | name, short name, role, colour, channel, birthday (opt-in), permissions |
| Chat | type (team group / 1:1), members, messages |
| Message | author (person or Isa), text, time, optional card |
| Card (proposal) | title, lines, amount, note (rules checked), actions, status, decided by, decided at |
| Rule | category, title, description, on/off, locked |
| Shift | person, day, hours, room, task, changed flag + reason, sick / off |
| Week plan | week, shifts, status (draft / published), version |
| Task | title, owner, due, recurring rule, done, log |
| Reminder | person, time, text |
| Appointment (reference only) | Doctolib reference, time, dentist, room. No patient details stored outside Doctolib [ASSUMPTION] |
| Waitlist offer | slot, number of patients offered, outcome |
| Call | time, caller type, topic, outcome, status (solved / handed over), transcript [OPEN retention] |
| Call-back | who (no patient name in team view), owner, due, done |
| Stock item | name, on hand, reorder level, unit |
| Order | vendor (Flink, supplier, bakery), items, total, status, approved by |
| Invoice | date, vendor, description, amount, status, linked order / delivery note, flag |
| Event | date, type (birthday, quality check, half day, team event), people |
| Trip (later) | traveller, destination, times, transport, hotel, buffers |
| Activity log | what, why, who, when |
