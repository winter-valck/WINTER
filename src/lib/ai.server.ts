
import { reasoningEffort } from "@/components/iu-chat/companion";

type Message = { role: "user" | "assistant"; content: string; images?: string[] | undefined };

export async function streamChat(messages: Message[], instructions: string, signal: AbortSignal) {
  const key = process.env['OPENAI_API_KEY'];
  if (!key) throw new Error("Configura OPENAI_API_KEY para conversar con la IA.");
  const effort = reasoningEffort(messages.at(-1)?.content ?? "", messages.some((m) => !!m.images?.length));
  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    signal,
    headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: process.env['OPENAI_MODEL'] || "gpt-4.1-mini",
      instructions,
      stream: true,
      ...(process.env['OPENAI_REASONING'] === "1" ? { reasoning: { effort } } : {}),
      input: messages.map((m) => m.role === "user" && m.images?.length
        ? { role: "user", content: [
            { type: "input_text", text: m.content || "Analiza esto." },
            ...m.images.map((image_url) => ({ type: "input_image", image_url, detail: "high" })),
          ] }
        : { role: m.role, content: m.content }),
    }),
  });
  if (!response.ok || !response.body) throw new Error("No pude conectar con el modelo de IA.");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let pending = "";
  const encoder = new TextEncoder();
  return new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for (;;) {
          const { value, done } = await reader.read();
          pending += decoder.decode(value, { stream: !done });
          const lines = pending.split("\n");
          pending = lines.pop() ?? "";
          for (const line of lines) {
            if (!line.startsWith("data:")) continue;
            const data = line.slice(5).trim();
            if (!data || data === "[DONE]") continue;
            const event = JSON.parse(data) as { type: string; delta?: string };
            if (event.type === "response.output_text.delta" && event.delta) controller.enqueue(encoder.encode(event.delta));
            if (event.type === "response.failed" || event.type === "error") throw new Error("La respuesta se interrumpió.");
          }
          if (done) break;
        }
        controller.close();
      } catch {
        controller.error(new Error("La respuesta se interrumpió."));
      } finally {
        reader.releaseLock();
      }
    },
    cancel() { void reader.cancel(); },
  });
}
