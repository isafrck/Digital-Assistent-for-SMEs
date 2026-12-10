# Feature: Supplies and procurement (incl. Flink)

Priority: Must.

## User stories

- As reception, when something runs out I say so in the group and Isa organises it.
- As the owner, I approve the order and never get surprised by a cost.

## Behaviour (from prototype)

- Stock list with current amount, reorder level and unit (toilet paper, hand soap, gloves M, masks, sterilization pouches, composite A2).
- **Weekly order** (planned): Friday 10:00 with the main dental supplier.
- **Urgent everyday items** (spontaneous): via Flink (quick commerce, delivery in about 45–60 min).
- Flow: Clara: "Toilet paper is out" → Isa: "Stock says 0 rolls (reorder level 12), soap 1 of 4" → card "Flink order" with items, prices, total €23.40, delivery estimate, note "Under €50: Sophie or Clara can approve" → approved → "Ordered, arrives ~8:35, Clara gets a ping" → delivered → stock updated, receipt filed under December costs.

## Requirements

- Any order needs approval according to the money rule.
- Stock levels: [OPEN] How are they tracked? Manual counts, delivery notes, or from orders minus usage? Prototype assumes Isa knows them.
- [OPEN] Flink business account and ordering method (API, partner program, or manual link). Clinical supplies cannot come from Flink.
- [OPEN] Which dental suppliers to integrate for the weekly order.
