// Creates the tabs + headers in SHEET_ID and fills the Isarbrook demo data (people, stock).
// Usage: npm run seed            (only fills empty tabs)
//        npm run seed -- --force (rewrites people + stock with demo data)
// Real team phone numbers: put them in the `people` tab by hand (or ALLOWED_PHONES), never in git.
import { env } from "../src/lib/env";
import { sheetsClient, TABS, type Tab } from "../src/lib/data/sheets";
import { DEMO_PEOPLE, DEMO_STOCK } from "../src/lib/data/demo-data";

async function main() {
  const { sheetId, serviceAccountJson } = env().sheets();
  const api = sheetsClient(serviceAccountJson);
  const force = process.argv.includes("--force");

  const meta = await api.spreadsheets.get({ spreadsheetId: sheetId });
  const existing = new Set(meta.data.sheets?.map((s) => s.properties?.title));
  const missing = (Object.keys(TABS) as Tab[]).filter((t) => !existing.has(t));
  if (missing.length) {
    await api.spreadsheets.batchUpdate({
      spreadsheetId: sheetId,
      requestBody: { requests: missing.map((title) => ({ addSheet: { properties: { title } } })) },
    });
    console.info("created tabs:", missing.join(", "));
  }

  const seed: Partial<Record<Tab, string[][]>> = {
    people: DEMO_PEOPLE.map((p) => [`+${p.phone}`, p.name, p.roleLabel ?? "", "TRUE", ""]),
    stock: DEMO_STOCK.map((s) => [s.item, String(s.onHand), String(s.reorderLevel), s.unit, String(s.priceEur), s.vendor]),
  };

  for (const tab of Object.keys(TABS) as Tab[]) {
    const current = await api.spreadsheets.values.get({ spreadsheetId: sheetId, range: `${tab}!A:Z` });
    const rows = current.data.values ?? [];
    const header = [...TABS[tab]];
    const data = seed[tab];
    if (rows.length <= 1 || (force && data)) {
      await api.spreadsheets.values.clear({ spreadsheetId: sheetId, range: `${tab}!A:Z` });
      await api.spreadsheets.values.update({
        spreadsheetId: sheetId,
        range: `${tab}!A1`,
        valueInputOption: "RAW",
        requestBody: { values: [header, ...(data ?? [])] },
      });
      console.info(`${tab}: header${data ? ` + ${data.length} demo rows` : ""}`);
    } else {
      console.info(`${tab}: has data, left as is (use --force to reseed people + stock)`);
    }
  }
  console.info("Done. Share the sheet only with the team and the service account, never 'anyone with the link'.");
}

main().catch((e) => {
  console.error("seed failed:", (e as Error).message);
  process.exit(1);
});
