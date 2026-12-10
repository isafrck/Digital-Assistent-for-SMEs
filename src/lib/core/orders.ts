import type { OrderLine, StockItem } from "./types";
import type { Eta } from "./messages";

// Flow B: the order is built by code from the stock tab, never by the model.
// Quantity = reorder level - on hand (at least 1). Prices come from the sheet.

export function buildOrder(stock: StockItem[], itemNames: string[]) {
  const wanted = stock.filter((s) => itemNames.some((n) => n.trim().toLowerCase() === s.item.toLowerCase()));
  if (!wanted.length) return null;

  const lines: OrderLine[] = wanted.map((s) => ({
    item: s.item,
    qty: Math.max(s.reorderLevel - s.onHand, 1),
    unit: s.unit,
    priceEur: s.priceEur,
    vendor: s.vendor,
    onHand: s.onHand,
    reorderLevel: s.reorderLevel,
  }));

  // Like a person would: add other items from the same vendor that are below their reorder level.
  const vendors = new Set(lines.map((l) => l.vendor));
  for (const s of stock) {
    if (vendors.has(s.vendor) && s.onHand < s.reorderLevel && !lines.some((l) => l.item === s.item)) {
      lines.push({ item: s.item, qty: s.reorderLevel - s.onHand, unit: s.unit, priceEur: s.priceEur, vendor: s.vendor, onHand: s.onHand, reorderLevel: s.reorderLevel });
    }
  }

  const totalEur = Math.round(lines.reduce((sum, l) => sum + l.qty * l.priceEur, 0) * 100) / 100;
  const vendor = [...vendors].join(" + ");
  // [GUESS] ETA text for the simulated order.
  // eta is a key; messages.ts turns it into words.
  const eta: Eta = [...vendors].every((v) => v.toLowerCase() === "flink") ? "45min" : "1-2days";
  return { vendor, eta, totalEur, lines };
}
