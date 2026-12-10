# 08 Privacy and GDPR notes

Not legal advice. These are the points the prototype already assumes, plus questions for a data-protection review before any real data is used.

## Already decided in the prototype

- **Patient data stays in Doctolib** (or the practice system). No patient names or health details in WhatsApp; the group only says "a patient". Locked rule.
- **Team consent**: Isa reading the team WhatsApp group requires documented consent of all members.
- Each employee's 1:1 chat is private; the owner does not see others' 1:1 chats in the real product.
- On the phone Isa says it is a digital assistant.

## Topics to review [OPEN]

- **Health data** (GDPR Art. 9) and medical confidentiality: what Isa processes during phone triage and appointment handling, legal basis, data processing agreements with every vendor (LLM, telephony, SMS, WhatsApp/Meta, hosting).
- **Data location**: EU hosting requirements for all processors, including the AI model provider.
- **Phone calls**: informing callers, whether calls are recorded or only transcribed, retention period. Recording a call without consent is a criminal offence in Germany.
- **Employee data**: sick reports (only "sick", no diagnosis should be stored), working times, birthdays (opt-in), preferences. Works-council-like considerations if applicable.
- **WhatsApp** as a channel for workplace communication in a healthcare setting: acceptable? Alternatives?
- **Retention and deletion**: chats, call transcripts, logs, invoices (tax law requires keeping invoices for years).
- **Access rights**: who sees costs, plans, call logs.
- **DPIA** (data protection impact assessment) likely required.
