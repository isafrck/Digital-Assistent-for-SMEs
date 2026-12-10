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
  if (e.whatsappMode !== "cloud") return new NextResponse("WhatsApp is in fake mode", { status: 503 });
  const p = req.nextUrl.searchParams;
  if (p.get("hub.mode") === "subscribe" && p.get("hub.verify_token") === e.whatsapp().verifyToken) {
    return new NextResponse(p.get("hub.challenge") ?? "", { status: 200, headers: { "Content-Type": "text/plain" } });
  }
  return new NextResponse("Forbidden", { status: 403 });
}

export async function POST(req: NextRequest) {
  const e = env();
  if (e.whatsappMode !== "cloud") return new NextResponse("WhatsApp is in fake mode", { status: 503 });
  const wa = e.whatsapp();

  // Signature first, on the raw body, before anything else.
  const raw = await req.text();
  if (!verifySignature(raw, req.headers.get("x-hub-signature-256"), wa.appSecret)) {
    console.warn({ msg: "webhook: bad signature" });
    return new NextResponse("Unauthorized", { status: 401 });
  }

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return new NextResponse("Bad Request", { status: 400 });
  }
  const { messages, statuses } = parseWebhook(body, wa.phoneNumberId);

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
        await intake(m, app.deps);
      } catch (err) {
        console.error({ msg: "webhook: intake crashed", from: maskPhone(m.from), error: (err as Error).message.slice(0, 200) });
      }
    }
  });
  return NextResponse.json({ ok: true });
}
