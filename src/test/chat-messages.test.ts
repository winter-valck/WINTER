import { describe, expect, it } from "vitest";
import { editedHistory, messageDate, messageTime, nextSpeechPhrase, regenerationHistory, requestMessages, speechChunks, toggleLike, type Msg } from "@/components/iu-chat/messages";

const now = new Date(2026, 11, 14, 11, 30).getTime();
const messages: Msg[] = [
  { id: 1, role: "user", content: "Hola 😊", createdAt: now, receivedAt: now + 1000, images: ["data:image/png;base64,test"] },
  { id: 2, role: "assistant", content: "Hola, soy Winter", createdAt: now + 2000 },
  { id: 3, role: "user", content: "¿Cómo estás?", createdAt: now + 3000 },
  { id: 4, role: "assistant", content: "Bien", createdAt: now + 4000 },
];

describe("Fechas del chat", () => {
  it("muestra hoy con fecha y hora local", () => {
    expect(messageDate(now, now)).toBe("Hoy · 14 de diciembre");
    expect(messageTime(now)).toBe("11:30");
  });
  it("distingue ayer", () => expect(messageDate(new Date(2026, 11, 13, 23).getTime(), now)).toBe("Ayer · 13 de diciembre"));
  it("distingue anteayer", () => expect(messageDate(new Date(2026, 11, 12, 12).getTime(), now)).toBe("Anteayer · 12 de diciembre"));
  it("muestra jueves y viernes con fecha", () => {
    expect(messageDate(new Date(2026, 11, 10).getTime(), now)).toBe("jueves · 10 de diciembre");
    expect(messageDate(new Date(2026, 11, 11).getTime(), now)).toBe("viernes · 11 de diciembre");
  });
});

describe("Continuidad y voz completa", () => {
  it("conserva nombres, gustos y proyectos de más de doce mensajes atrás", () => {
    const history: Msg[] = Array.from({ length: 20 }, (_, id) => ({
      id, role: id % 2 ? "assistant" : "user", createdAt: id,
      content: id === 0 ? "Soy Karina, me gusta el jazz y preparo mi proyecto de cocina." : "Continuamos la conversación.",
    }));
    const request = requestMessages(history);
    expect(request).toHaveLength(20);
    expect(request[0]?.content).toBe(history[0]?.content);
    expect(request.at(-1)?.content).toBe(history.at(-1)?.content);
  });
  it("limita el contexto sin perder la pregunta más reciente", () => {
    const history: Msg[] = Array.from({ length: 60 }, (_, id) => ({ id, role: "user", createdAt: id, content: "Texto ".repeat(400) }));
    history[59] = { id: 59, role: "user", createdAt: 59, content: "¿Qué riesgos tiene mi idea?" };
    const request = requestMessages(history);
    expect(request.length).toBeLessThanOrEqual(40);
    expect(request.reduce((sum, m) => sum + m.content.length, 0)).toBeLessThanOrEqual(60000);
    expect(request.at(-1)?.content).toBe("¿Qué riesgos tiene mi idea?");
  });
  it("empieza con frases completas y conserva el resto hasta el final del texto", () => {
    const text = "Primero escucho. Después comparo ventajas, riesgos y alternativas. Y te doy una conclusión clara";
    let remaining = text;
    const released: string[] = [];
    let phrase: string | null;
    while ((phrase = nextSpeechPhrase(remaining)) !== null) {
      released.push(phrase); remaining = remaining.slice(phrase.length);
    }
    expect(released[0]).toBe("Primero escucho. ");
    expect([...released, remaining].join("")).toBe(text);
    expect(remaining).toBe("Y te doy una conclusión clara");
  });
  it("no corta una palabra en un texto largo sin puntuación", () => {
    const phrase = nextSpeechPhrase("palabra ".repeat(30));
    expect(phrase).not.toBeNull();
    expect(phrase?.endsWith(" ")).toBe(true);
    expect(nextSpeechPhrase("Todavía estoy" )).toBeNull();
  });
  it("no divide un decimal cuando el punto llega antes que las cifras", () => {
    expect(nextSpeechPhrase("El resultado es 3.")).toBeNull();
    expect(nextSpeechPhrase("El resultado es 3.14. Después lo comprobamos")).toBe("El resultado es 3.14. ");
  });
});

describe("Acciones del mensaje", () => {
  it("editar reenvía el texto sin conservar las respuestas posteriores ni la recepción anterior", () => {
    const result = editedHistory(messages, 1, " Hola nuevo 😊 ", now + 5000);
    expect(result).toEqual([{ id: 1, role: "user", content: "Hola nuevo 😊", createdAt: now + 5000, images: messages[0]?.images, edited: true }]);
    expect(messages).toHaveLength(4);
  });
  it("no permite editar mensajes de Winter o texto vacío", () => {
    expect(editedHistory(messages, 2, "Cambio", now)).toBeNull();
    expect(editedHistory(messages, 1, "  ", now)).toBeNull();
  });
  it("regenerar usa solo el contexto anterior a la respuesta elegida", () => {
    expect(regenerationHistory(messages, 2)).toEqual(messages.slice(0, 1));
    expect(regenerationHistory(messages, 4)).toEqual(messages.slice(0, 3));
    expect(regenerationHistory(messages, 1)).toBeNull();
  });
  it("me gusta se activa y se quita solo en respuestas de Winter", () => {
    const liked = toggleLike(messages, 2);
    expect(liked[1]?.liked).toBe(true);
    expect(toggleLike(liked, 2)[1]?.liked).toBe(false);
    expect(toggleLike(messages, 1)).toEqual(messages);
  });
  it("no lee emojis, conserva el texto y divide mensajes largos dentro del límite de voz", () => {
    expect(speechChunks("Hola 😊, estoy feliz ❤️")).toEqual(["Hola , estoy feliz"]);
    const text = "Una frase larga. ".repeat(200).trim();
    const chunks = speechChunks(text);
    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks.every((chunk) => chunk.length <= 1200)).toBe(true);
    expect(chunks.join(" ")).toBe(text);
  });
});