# Feature: Travel

Priority: Later. Lisa asked for it (booking transport, hotels, buffer times). Built in the generic prototype.

## Behaviour

- Trip request: traveller, destination city, appointment venue, date, start/end, leaving from, transport (Isa picks / train / flight), hotel (only if needed / always / no).
- Isa proposes options with itinerary (outbound, appointment, return, hotel if needed) and books **only after approval**.
- **Buffer times** (placeholder values, rules to be defined by Lisa):

| Buffer | Default |
|---|---|
| Transfer to/from station or airport | 30 min |
| At the station before the train | 15 min |
| At the airport before the flight | 90 min |
| Arrive at venue before start | 45 min |
| After the appointment ends | 30 min |
| Earliest departure from home | 06:00 |
| Latest arrival home | 21:00 |

- Warns if buffers do not fit in one day → hotel needed.
- Export: .ics file (outbound, appointment, return, hotel) for Outlook, Google, Apple Calendar; Google Calendar link.

## Dental fit [ASSUMPTION]

Training courses (CME), congresses. Low priority for v1.

[OPEN] Final buffer rules (Lisa). Booking providers.
