import { NextResponse } from "next/server";
import { env } from "@/lib/env";

export const dynamic = "force-dynamic";

/** Shows which parts are real and which are stand-ins. No secrets. */
export async function GET() {
  const e = env();
  return NextResponse.json({
    ok: true,
    channel: e.channel,
    whatsapp: e.channel === "telegram" ? "off" : e.whatsappMode,
    ai: e.aiMode === "claude" ? e.model : "mock",
    speech: e.speechMode,
    data: e.dataBackend,
  });
}
