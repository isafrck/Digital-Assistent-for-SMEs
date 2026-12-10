import { env } from "@/lib/env";
import { Logo } from "./Logo";

export const dynamic = "force-dynamic";

// No login means no web UI with data. This page only shows which parts are real.
export default function Home() {
  const e = env();
  return (
    <main style={{ maxWidth: 640, margin: "60px auto", padding: 24 }}>
      <Logo />
      <div style={{ background: "var(--aqua-mist)", borderRadius: "var(--radius-card)", padding: 24, marginTop: 24 }}>
        <h3>Status</h3>
        <ul>
          <li>Channel: <b>{e.channel}</b></li>
          {e.channel === "whatsapp" && <li>WhatsApp: <b>{e.whatsappMode}</b></li>}
          <li>AI: <b>{e.aiMode === "claude" ? e.model : "mock"}</b></li>
          <li>Speech: <b>{e.speechMode}</b></li>
          <li>Data: <b>{e.dataBackend}</b></li>
        </ul>
        <p>Webhook: <code>{e.channel === "telegram" ? "/api/telegram/webhook" : "/api/whatsapp/webhook"}</code> · Health: <code>/api/health</code></p>
        {e.channel === "whatsapp" && e.whatsappMode === "fake" && (
          <p>
            <a href="/simulator">Open the local WhatsApp simulator</a> (fake mode only)
          </p>
        )}
      </div>
    </main>
  );
}
