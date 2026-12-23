import { winterSpeechRequest } from "@/lib/winter-speech";

import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

const Body = z.object({ text: z.string().min(1).max(1200) });

function wavFromPcm(pcm: Buffer, rate: number) {
  const header = Buffer.alloc(44);
  header.write("RIFF", 0); header.writeUInt32LE(36 + pcm.length, 4);
  header.write("WAVEfmt ", 8); header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); header.writeUInt16LE(1, 22);
  header.writeUInt32LE(rate, 24); header.writeUInt32LE(rate * 2, 28);
  header.writeUInt16LE(2, 32); header.writeUInt16LE(16, 34);
  header.write("data", 36); header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}

export const Route = createFileRoute("/api/speech")({
  server: { handlers: {
    POST: async ({ request }) => {
      const parsed = Body.safeParse(await request.json().catch(() => null));
      if (!parsed.success) return new Response("Bad request", { status: 400 });
      const key = process.env['GEMINI_API_KEY'];
      if (!key) return new Response("Speech unavailable", { status: 503 });
      try {
        const model = process.env['GEMINI_TTS_MODEL'] || "gemini-2.5-pro-preview-tts";
        const speech = winterSpeechRequest(parsed.data.text);
        const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent", {
          method: "POST", signal: request.signal,
          headers: { "Content-Type": "application/json", "x-goog-api-key": key },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: speech.contents[0]!.parts[0]!.text + "\n" + parsed.data.text }] }],
            generationConfig: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: speech.generationConfig.speechConfig.voiceConfig } },
          }),
        });
        if (!response.ok) return new Response("Speech unavailable", { status: 502 });
        const result = await response.json() as { candidates?: { content?: { parts?: { inlineData?: { data: string; mimeType?: string } }[] } }[] };
        const audio = result.candidates?.[0]?.content?.parts?.find((p) => p.inlineData)?.inlineData;
        if (!audio) return new Response("Speech unavailable", { status: 502 });
        const bytes = Buffer.from(audio.data, "base64");
        const mime = audio.mimeType ?? "audio/L16;rate=24000";
        const rate = Number(/rate=(\d+)/i.exec(mime)?.[1] ?? 24000);
        const wav = bytes.subarray(0, 4).toString() === "RIFF" ? bytes : wavFromPcm(bytes, rate);
        return new Response(Uint8Array.from(wav), { headers: { "Content-Type": "audio/wav", "Cache-Control": "no-store" } });
      } catch {
        return new Response("Speech unavailable", { status: 502 });
      }
    },
  } },
});
