import type { Env } from "../env";

// Speech-to-text for WhatsApp voice notes (OGG/Opus). Claude does not take audio input,
// so voice goes through a speech service first; the text then goes to Claude.
// The audio buffer is only held in memory; the caller drops it right after.

export async function transcribe(audio: Buffer, mime: string, env: Env): Promise<string> {
  switch (env.speechMode) {
    case "azure":
      return azure(audio, mime, env);
    case "whisper":
      return whisper(audio, mime, env);
    default:
      return env.language === "de"
        ? "Erinnere mich um 12, das Labor wegen der Krone für Freitag anzurufen."
        : "Remind me at 12 to call the lab about the crown for Friday.";
  }
}

/**
 * Azure AI Speech, short-audio REST API (up to ~60 s, fine for voice notes). Accepts OGG/Opus.
 * [GUESS] verify the endpoint for your region in the Azure portal; use an EU region (e.g. germanywestcentral).
 */
async function azure(audio: Buffer, mime: string, env: Env): Promise<string> {
  const { key, region } = env.azureSpeech();
  const url =
    `https://${region}.stt.speech.microsoft.com/speech/recognition/conversation/cognitiveservices/v1` +
    `?language=${encodeURIComponent(env.speechLanguage)}&format=simple`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Ocp-Apim-Subscription-Key": key,
      "Content-Type": mime.startsWith("audio/ogg") ? "audio/ogg; codecs=opus" : mime,
      Accept: "application/json",
    },
    body: new Uint8Array(audio),
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) throw new Error(`Azure Speech HTTP ${res.status}`);
  const data = (await res.json()) as { RecognitionStatus?: string; DisplayText?: string };
  if (data.RecognitionStatus !== "Success" || !data.DisplayText) throw new Error(`Azure Speech: ${data.RecognitionStatus ?? "no result"}`);
  return data.DisplayText;
}

/** Any OpenAI-compatible /audio/transcriptions endpoint (Whisper). */
async function whisper(audio: Buffer, mime: string, env: Env): Promise<string> {
  const { apiKey, baseUrl, model } = env.whisper();
  const form = new FormData();
  const ext = mime.includes("ogg") ? "ogg" : mime.includes("mpeg") ? "mp3" : mime.includes("mp4") ? "m4a" : "webm";
  form.append("file", new Blob([new Uint8Array(audio)], { type: mime }), `voice.${ext}`);
  form.append("model", model);
  form.append("language", env.speechLanguage.slice(0, 2));
  const res = await fetch(`${baseUrl.replace(/\/$/, "")}/audio/transcriptions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}` },
    body: form,
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) throw new Error(`Transcription HTTP ${res.status}`);
  const data = (await res.json()) as { text?: string };
  if (!data.text) throw new Error("Transcription returned no text");
  return data.text.trim();
}
