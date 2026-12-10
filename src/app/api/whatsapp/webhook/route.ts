import { after, NextResponse, type NextRequest } from "next/server";
import { env, maskPhone } from "@/lib/env";
import { getApp } from "@/lib/app";
import { parseWebhook, verifySignature } from "@/lib/channels/whatsapp/webhook";
import { intake } from "@/lib/core/intake";
import { audit } from "@/lib/core/audit";

// Thin route: verify -> parse -> respond 200 -> process in after().
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Meta's verification handshake when you register the webhook URL. */
export async function GET(req: NextRequest) {
  const e = env();
  if (e.channel !== "whatsapp" || e.whatsappMode !== "cloud") return new NextResponse("WhatsApp is not the active channel", { status: 503 });
  const p = req.nextUrl.searchParams;
  if (!e.whatsappVerifyToken) {
    console.warn({ msg: "webhook verify: WHATSAPP_VERIFY_TOKEN is empty in .env (restart npm run dev after setting it)" });
    return new NextResponse("Forbidden", { status: 403 });
  }
  if (p.get("hub.mode") === "subscribe" && p.get("hub.verify_token") === e.whatsappVerifyToken) {
    console.info({ msg: "webhook verify: ok" });
    return new NextResponse(p.get("hub.challenge") ?? "", { status: 200, headers: { "Content-Type": "text/plain" } });
  }
  console.warn({ msg: "webhook verify: token does not match WHATSAPP_VERIFY_TOKEN" });
  return new NextResponse("Forbidden", { status: 403 });
}

export async function POST(req: NextRequest) {
  const e = env();
  if (e.channel !== "whatsapp" || e.whatsappMode !== "cloud") return new NextResponse("WhatsApp is not the active channel", { status: 503 });
  const wa = e.whatsapp();

  // Signature first, on the raw body, before anything else.
  const raw = await req.text();
  if (!verifySignature(raw, req.headers.get("x-hub-signature-256"), wa.appSecret)) {
    console.warn("[webhook] signature FAILED: check WHATSAPP_APP_SECRET (App settings > Basic), then restart npm run dev");
    return new NextResponse("Unauthorized", { status: 401 });
  }

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return new NextResponse("Bad Request", { status: 400 });
  }
  const { messages, statuses, invalid, otherNumberIds } = parseWebhook(body, wa.phoneNumberId);
  console.info(
    `[webhook] signature ok, ${messages.length} message(s), ${statuses.length} status update(s)` +
      (invalid ? ", payload not a WhatsApp message event (ignored)" : "") +
      (otherNumberIds.length
        ? `, IGNORED events for phone_number_id ${otherNumberIds.join(",")} (ours is ...${wa.phoneNumberId.slice(-4)}; dashboard "Test" events use a fake id)`
        : ""),
  );

  // Answer Meta right away; do the work after the response (Meta retries slow webhooks).
  after(async () => {
    const app = await getApp();
    for (const s of statuses) {
      if (s.status === "failed") {
        console.warn({ msg: "whatsapp delivery failed", to: maskPhone(s.recipient), error: s.error });
        await audit(app.deps.repo, s.recipient, "send_failed", undefined, s.error ?? "failed");
      }
    }
    for (const m of messages) {
      try {
        console.info(`[webhook] from ${maskPhone(m.from)}: ${m.kind}`);
        await intake(m, app.deps);
      } catch (err) {
        console.error(`[webhook] intake CRASHED for ${maskPhone(m.from)}: ${(err as Error).message.slice(0, 300)}`);
      }
    }
  });
  return NextResponse.json({ ok: true });
}
