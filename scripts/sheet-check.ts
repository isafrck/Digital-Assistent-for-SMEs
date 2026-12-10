// Read-only connection check: auth + list tabs. Usage: npm run sheet:check
import { env } from "../src/lib/env";
import { sheetsClient } from "../src/lib/data/sheets";

async function main() {
  const { sheetId, serviceAccountJson } = env().sheets();
  const api = sheetsClient(serviceAccountJson);
  const meta = await api.spreadsheets.get({ spreadsheetId: sheetId, fields: "properties.title,sheets.properties.title" });
  console.info("ok, sheet:", meta.data.properties?.title);
  console.info("tabs:", meta.data.sheets?.map((s) => s.properties?.title).join(", "));
}
main().catch((e) => {
  console.error("sheet check failed:", (e as Error).message);
  process.exit(1);
});
