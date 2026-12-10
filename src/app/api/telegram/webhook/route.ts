import { after, NextResponse, type NextRequest } from "next/server";
import { env, maskPhone } from "@/lib/env";
import { getApp } from "@/lib/app";
import { TelegramChannel } from "@/lib/channels/telegram/client";
import { parseUpdate, verifySecret } from "@/lib/channels/telegram/webhook";
import { intake } from "@/lib/core/intake";

// Thin route: verify secret -> parse -> respond 200 -> process in after().
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const e = env();
  if (e.channel !== "telegram") return new NextResponse("Telegram is not the active channel", { status: 503 });
  const tg = e.telegram();

  // Secret first, before the body is parsed.
  if (!verifySecret(req.headers.get("x-telegram-bot-api-secret-token"), tg.webhookSecret)) {
    console.warn("[telegram] secret FAILED: the webhook was registered with a different TELEGRAM_WEBHOOK_SECRET (run npm run telegram -- set <url>)");
    return new NextResponse("Unauthorized", { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return new NextResponse("Bad Request", { status: 400 });
  }
  const { messages, callbacks, invalid } = parseUpdate(body);
  console.info(`[telegram] secret ok, ${messages.length} message(s)` + (invalid ? ", payload not a Telegram update (ignored)" : ""));

  // Answer Telegram right away; it repeats updates until it gets a 200.
  after(async () => {
    const app = await getApp();
    const channel = app.deps.channel;
    if (channel instanceof TelegramChannel) {
      for (const c of callbacks) {
        await channel.answerCallback(c.id);
        await channel.clearButtons(c.chatId, c.messageId);
      }
    }
    for (const m of messages) {
      try {
        console.info(`[telegram] from ${maskPhone(m.from)}: ${m.kind}`);
        await intake(m, app.deps);
      } catch (err) {
        console.error(`[telegram] intake CRASHED for ${maskPhone(m.from)}: ${(err as Error).message.slice(0, 300)}`);
      }
    }
  });
  return NextResponse.json({ ok: true });
}
