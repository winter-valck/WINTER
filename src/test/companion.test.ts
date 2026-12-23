import { describe, expect, it } from "vitest";
import { creatorReply, deviceTimeReply, reasoningEffort } from "@/components/iu-chat/companion";

describe("Identidad de Winter", () => {
  it("nombra a Aron Valck, su propósito y su afecto solo cuando se lo preguntan", () => {
    const answer = creatorReply("¿Quién te creó?", 0);
    expect(answer).toContain("Aron Valck");
    expect(answer).toContain("compañera fiel y leal");
    expect(answer).toContain("para ti");
    expect(creatorReply("Hola, ¿cómo estás?")).toBeNull();
  });

  it("varía la respuesta sobre su creador sin cambiar su identidad", () => {
    const answers = [0, 1, 2, 3].map((variation) => creatorReply("Háblame de tu creador", variation));
    expect(new Set(answers).size).toBe(4);
    for (const answer of answers) expect(answer).toContain("Aron Valck");
  });
});

describe("Hora y fecha del dispositivo", () => {
  const now = new Date("2026-12-14T19:05:00.000Z");

  it("responde con la hora de Perú y Colombia", () => {
    expect(deviceTimeReply("¿Qué hora es?", now, "America/Lima")).toBe("Son las 2:05 p. m., según la hora de tu dispositivo.");
    expect(deviceTimeReply("¿Qué hora es?", now, "America/Bogota")).toBe("Son las 2:05 p. m., según la hora de tu dispositivo.");
  });

  it("cambia la hora al cambiar la zona del dispositivo", () => {
    expect(deviceTimeReply("Dime la hora", now, "America/New_York")).toBe("Son las 2:05 p. m., según la hora de tu dispositivo.");
    expect(deviceTimeReply("Dime la hora", now, "America/Argentina/Buenos_Aires")).toBe("Son las 4:05 p. m., según la hora de tu dispositivo.");
  });

  it("responde la fecha local y no interrumpe otras preguntas", () => {
    expect(deviceTimeReply("¿Qué fecha es?", now, "America/Santiago")).toBe("Hoy es lunes, 14 de diciembre de 2026, según la fecha de tu dispositivo.");
    expect(deviceTimeReply("¿A qué hora conviene estudiar mañana?", now, "America/Lima")).toBeNull();
  });
});


describe("Criterio lógico", () => {
  it.each(["¿Cuántos meses tienen 28 días?", "¿Qué pesa más, un kilo de hierro o de plumas?", "Dame la respuesta típica", "Si todos son falsos, ¿es verdadero?"])("usa razonamiento en preguntas comunes y trampas: %s", (text) => {
    expect(reasoningEffort(text)).toBe("medium");
  });
  it("mantiene un saludo simple ágil pero razona sobre imágenes", () => {
    expect(reasoningEffort("Hola")).toBe("low");
    expect(reasoningEffort("Hola", true)).toBe("medium");
  });
});
