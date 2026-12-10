# 10 Open questions

Decisions the team still has to make. Nothing below has been decided.

## Technology (for the dev team)

1. **Tech stack**: languages, frameworks, hosting. Not decided.
2. **Architecture**: not decided. (How Isa's AI reasoning, rules and integrations fit together is for the dev team to propose.)
3. **AI model provider(s)** for chat, phone voice, transcription, invoice reading, with EU data handling.
4. **Repository and setup** so everyone has the same basics (agreed as the first step, details open).
5. **Web dashboard vs WhatsApp only** for staff; mobile app?

## Product scope

6. Is the v1 cut in [01-product-overview.md](01-product-overview.md) right (dental Musts: chats, rules, shifts, Doctolib, phone, supplies, costs)?
7. Do travel, inbox, voice memos and meetings stay in the dental product or only for other industries later?
8. Roles: more than one owner? Practice manager role? Who edits rules?
9. UI language: English only, or German localisation for German practices?

## Integrations and feasibility

10. WhatsApp: can Isa read an existing team group via official APIs? Fallback?
11. Doctolib: API or partner access to read and move appointments?
12. Telephony and voice provider; how "reception is busy" is detected.
13. Flink business ordering; dental supplier ordering.
14. Payments: execute or only prepare? Accounting export (DATEV?).
15. Source of truth for shifts, hours and vacation balances.
16. How stock levels are known.

## Behaviour

17. What happens if a patient does not confirm a move by SMS?
18. How rules written in plain language are made checkable.
19. When new rules take effect; how conflicts are handled.
20. When Isa speaks in the group vs stays silent.
21. How colleagues agree to cover (e.g. Isabel covering Lena).
22. Medical triage script: who signs it off.
23. Travel buffer rules (Lisa to define).

## Privacy

24. All points in [08-privacy-gdpr.md](08-privacy-gdpr.md).

## Business

25. Pricing and target price point for small practices.
26. Pilot practice?
