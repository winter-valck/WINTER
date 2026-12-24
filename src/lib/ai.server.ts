
import { reasoningEffort } from "@/components/iu-chat/companion";

type Message = { role: "user" | "assistant"; content: string; images?: string[] | undefined };

function streamCompatibleChat(
  messages: Message[],
  instructions: string,
  signal: AbortSignal,
  baseUrl: string,
  key: string,
  model: string,
) {
  const endpoint = baseUrl.replace(/\/+$/, "").endsWith("/chat/completions")
    ? baseUrl.replace(/\/+$/, "")
    : `${baseUrl.replace(/\/+$/, "")}/chat/completions`;
  return fetch(endpoint, {
    method: "POST",
    signal,
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      stream: true,
      messages: [
        { role: "system", content: instructions },
        ...messages.map((message) => message.role === "user" && message.images?.length
          ? {
              role: "user",
              content: [
                { type: "text", text: message.content || "Analiza esto." },
                ...message.images.map((url) => ({ type: "image_url", image_url: { url } })),
              ],
            }
          : { role: message.role, content: message.content }),
      ],
    }),
  }).then((response) => {
    if (!response.ok || !response.body) throw new Error("No pude conectar con el proveedor de IA.");
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    const encoder = new TextEncoder();
    let pending = "";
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
              const event = JSON.parse(data) as {
                choices?: { delta?: { content?: string | { text?: string }[] | null } }[];
                error?: unknown;
              };
              if (event.error) throw new Error("El proveedor de IA rechazó la solicitud.");
              const content = event.choices?.[0]?.delta?.content;
              if (typeof content === "string" && content) controller.enqueue(encoder.encode(content));
              else if (Array.isArray(content)) {
                for (const part of content) if (part.text) controller.enqueue(encoder.encode(part.text));
              }
            }
            if (done) break;
          }
          controller.close();
        } catch {
          controller.error(new Error("La respuesta del proveedor se interrumpió."));
        } finally {
          reader.releaseLock();
        }
      },
      cancel() { void reader.cancel(); },
    });
  });
}

export async function streamChat(messages: Message[], instructions: string, signal: AbortSignal) {
  const compatibleBaseUrl = process.env["LLM_API_BASE_URL"]?.trim();
  const compatibleKey = process.env["LLM_API_KEY"]?.trim();
  const compatibleModel = process.env["LLM_MODEL"]?.trim();
  if (compatibleBaseUrl || compatibleKey || compatibleModel) {
    if (!compatibleBaseUrl || !compatibleKey || !compatibleModel) {
      throw new Error("Configura LLM_API_BASE_URL, LLM_API_KEY y LLM_MODEL para el proveedor elegido.");
    }
    return streamCompatibleChat(messages, instructions, signal, compatibleBaseUrl, compatibleKey, compatibleModel);
  }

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
