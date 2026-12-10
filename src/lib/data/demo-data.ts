import type { Person, StockItem } from "../core/types";

// Fictional test data only (Isarbrook Dental, names from the spec). Phone numbers are fake.

export const DEMO_PEOPLE: Person[] = [
  { phone: "4915100000001", name: "Clara", roleLabel: "Reception", active: true },
  { phone: "4915100000002", name: "Lena", roleLabel: "Dental assistant", active: true },
  { phone: "4915100000003", name: "Tom", roleLabel: "Dental assistant", active: true },
  { phone: "4915100000004", name: "Mehmet", roleLabel: "Dental assistant", active: true },
  { phone: "4915100000005", name: "Sophie Brandt", roleLabel: "Practice owner", active: true },
];

export const DEMO_STOCK: StockItem[] = [
  { item: "Toilet paper", onHand: 0, reorderLevel: 12, unit: "rolls", priceEur: 0.65, vendor: "Flink" },
  { item: "Hand soap", onHand: 1, reorderLevel: 4, unit: "bottles", priceEur: 3.9, vendor: "Flink" },
  { item: "Gloves M", onHand: 6, reorderLevel: 10, unit: "boxes", priceEur: 8.5, vendor: "Alpenmed" },
  { item: "Masks", onHand: 4, reorderLevel: 6, unit: "boxes", priceEur: 6.2, vendor: "Alpenmed" },
  { item: "Sterilization pouches", onHand: 2, reorderLevel: 5, unit: "packs", priceEur: 14.9, vendor: "Alpenmed" },
];
