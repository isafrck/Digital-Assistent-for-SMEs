// Send a test WhatsApp message: npm run wa:send -- +4917... "Hallo"
// Only works inside the 24-hour window (the recipient must have written to the test number first),
// or for numbers registered as test recipients when Meta's sample "hello_world" template is used (not built here).
import { env } from "../src/lib/env";
import { WhatsAppChannel } from "../src/lib/channels/whatsapp/client";

async function main() {
  const [to, ...words] = process.argv.slice(2);
  if (!to) throw new Error('usage: npm run wa:send -- +4917... "Hallo"');
  const e = env();
  const w = e.whatsapp();
  const ch = new WhatsAppChannel({ accessToken: w.accessToken, phoneNumberId: w.phoneNumberId, graphVersion: w.graphVersion, maxMediaBytes: e.maxMediaBytes });
  await ch.sendText(to.replace(/[^\d]/g, ""), words.join(" ") || "Hallo von Isa 👋");
  console.info("sent");
}

main().catch((e) => {
  console.error((e as Error).message);
  process.exit(1);
});
