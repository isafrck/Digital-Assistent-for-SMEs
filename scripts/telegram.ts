// Telegram bot setup. Usage:
//   npm run telegram -- me                  check the bot token (prints the bot's @username)
//   npm run telegram -- set <https-url>     register <url>/api/telegram/webhook with the secret
//   npm run telegram -- info                show the registered webhook and the last delivery error
//   npm run telegram -- delete              remove the webhook
import { env } from "../src/lib/env";

async function api(method: string, body: Record<string, unknown> = {}) {
  const { botToken } = env().telegram();
  const res = await fetch(`https://api.telegram.org/bot${botToken}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = (await res.json()) as { ok: boolean; result?: unknown; description?: string };
  if (!data.ok) throw new Error(`${method}: ${data.description ?? `HTTP ${res.status}`}`);
  return data.result;
}

async function main() {
  const [cmd, arg] = process.argv.slice(2);
  const { webhookSecret } = env().telegram();
  if (cmd === "me") {
    const me = (await api("getMe")) as { username: string; first_name: string };
    console.info(`ok, bot: ${me.first_name} (@${me.username})`);
  } else if (cmd === "set") {
    if (!arg?.startsWith("https://")) throw new Error("usage: npm run telegram -- set https://your-tunnel.trycloudflare.com");
    const url = `${arg.replace(/\/+$/, "")}/api/telegram/webhook`;
    await api("setWebhook", { url, secret_token: webhookSecret, allowed_updates: ["message", "callback_query"], drop_pending_updates: true });
    console.info(`ok, webhook set to ${url}`);
  } else if (cmd === "info") {
    const i = (await api("getWebhookInfo")) as { url?: string; pending_update_count?: number; last_error_message?: string; last_error_date?: number };
    console.info({ url: i.url || "(none)", pending: i.pending_update_count, last_error: i.last_error_message ?? "none" });
  } else if (cmd === "delete") {
    await api("deleteWebhook");
    console.info("ok, webhook removed");
  } else {
    console.info("usage: npm run telegram -- me | set <https-url> | info | delete");
  }
}
main().catch((e) => {
  console.error("telegram failed:", (e as Error).message);
  process.exit(1);
});
