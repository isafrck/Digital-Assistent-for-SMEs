import { NextResponse, type NextRequest } from "next/server";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { env } from "@/lib/env";
import { getApp } from "@/lib/app";
import { intake } from "@/lib/core/intake";
import { DEMO_PEOPLE } from "@/lib/data/demo-data";

// Local WhatsApp simulator, ONLY in WHATSAPP_MODE=fake. It feeds the same intake() as the real webhook,
// so the demo runs without Meta. Disabled (404) when talking to the real WhatsApp API.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const Send = z.object({
  from: z.string().regex(/^\d{6,15}$/),
  text: z.string().max(2000).optional(),
  buttonId: z.string().max(100).optional(),
  file: z.object({ base64: z.string().max(14_000_000), mime: z.string(), caption: z.string().max(500).optional() }).optional(),
});

function disabled() {
  return env().channel !== "whatsapp" || env().whatsappMode !== "fake";
}

export async function GET() {
  if (disabled()) return new NextResponse("Not found", { status: 404 });
  const app = await getApp();
  const people = app.memory ? await app.memory.people.listActive() : DEMO_PEOPLE;
  return NextResponse.json({
    people,
    sent: app.fake?.sent ?? [],
    sheet: app.memory
      ? { entries: app.memory.data.entries, stock: app.memory.data.stock, audit: app.memory.data.audit.slice(-40), proposals: app.memory.data.proposals.slice(-20) }
      : null,
  });
}

export async function POST(req: NextRequest) {
  if (disabled()) return new NextResponse("Not found", { status: 404 });
  const app = await getApp();
  const body = Send.parse(await req.json());
  const base = { wamid: `sim.${randomUUID()}`, from: body.from, at: new Date().toISOString() };

  if (body.buttonId) {
    await intake({ ...base, kind: "button", buttonId: body.buttonId }, app.deps);
  } else if (body.file) {
    const mediaId = `media.${randomUUID()}`;
    app.fake!.putMedia(mediaId, Buffer.from(body.file.base64, "base64"), body.file.mime);
    const kind = body.file.mime.startsWith("audio/") ? "audio" : body.file.mime === "application/pdf" ? "document" : "image";
    await intake({ ...base, kind, mediaId, mime: body.file.mime, caption: body.file.caption }, app.deps);
  } else if (body.text) {
    await intake({ ...base, kind: "text", text: body.text }, app.deps);
  }
  return NextResponse.json({ ok: true });
}
