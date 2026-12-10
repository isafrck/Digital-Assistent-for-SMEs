import type { Person, StockItem } from "../core/types";

// Fictional test data only (Isarbrook Dental, names from the spec). Phone numbers are fake.

export const DEMO_PEOPLE: Person[] = [
  { phone: "4915100000001", name: "Clara", roleLabel: "Rezeption", active: true },
  { phone: "4915100000002", name: "Lena", roleLabel: "ZFA", active: true },
  { phone: "4915100000003", name: "Tom", roleLabel: "ZFA", active: true },
  { phone: "4915100000004", name: "Mehmet", roleLabel: "ZFA", active: true },
  { phone: "4915100000005", name: "Sophie Brandt", roleLabel: "Praxisinhaberin", active: true },
];

export const DEMO_STOCK: StockItem[] = [
  { item: "Toilettenpapier", onHand: 0, reorderLevel: 12, unit: "Rollen", priceEur: 0.65, vendor: "Flink" },
  { item: "Handseife", onHand: 1, reorderLevel: 4, unit: "Flaschen", priceEur: 3.9, vendor: "Flink" },
  { item: "Handschuhe M", onHand: 6, reorderLevel: 10, unit: "Boxen", priceEur: 8.5, vendor: "Alpenmed" },
  { item: "Masken", onHand: 4, reorderLevel: 6, unit: "Boxen", priceEur: 6.2, vendor: "Alpenmed" },
  { item: "Sterilisationsbeutel", onHand: 2, reorderLevel: 5, unit: "Packungen", priceEur: 14.9, vendor: "Alpenmed" },
];
