import { describe, expect, it } from "vitest";
import { attachmentsFit, DEFAULT_CAMERA_FACING, nextCameraFacing, videoSampleTimes } from "@/components/iu-chat/media";
import { requestMessages, type Msg } from "@/components/iu-chat/messages";
import { reasoningEffort } from "@/components/iu-chat/companion";

describe("Cámara de Winter", () => {
  it("abre siempre con la cámara trasera por defecto", () => {
    expect(DEFAULT_CAMERA_FACING).toBe("environment");
  });
  it("gira entre trasera y frontal y conserva la alternancia en ambos modos", () => {
    expect(nextCameraFacing("environment")).toBe("user");
    expect(nextCameraFacing("user")).toBe("environment");
  });
});

describe("Comprensión de video y contexto visual", () => {
  it("permite cuatro fotos sin borrar las anteriores y rechaza un quinto adjunto", () => {
    expect(attachmentsFit(Array(4).fill({ kind: "image" }))).toBe(true);
    expect(attachmentsFit(Array(5).fill({ kind: "image" }))).toBe(false);
  });
  it("permite doce momentos visuales, no dos videos de ocho momentos", () => {
    expect(attachmentsFit([{ kind: "video", frames: Array(8).fill("foto") }, { kind: "video", frames: Array(4).fill("foto") }])).toBe(true);
    expect(attachmentsFit([{ kind: "video", frames: Array(8).fill("foto") }, { kind: "video", frames: Array(8).fill("foto") }])).toBe(false);
  });
  it("muestra distintos momentos del principio, centro y final", () => {
    const times = videoSampleTimes(16);
    expect(times).toEqual([1, 3, 5, 7, 9, 11, 13, 15]);
  });
  it("limita los videos largos a ocho momentos y rechaza duraciones ilegibles", () => {
    expect(videoSampleTimes(120)).toHaveLength(8);
    expect(videoSampleTimes(1)).toEqual([0.25, 0.75]);
    expect(() => videoSampleTimes(Infinity)).toThrow();
    expect(() => videoSampleTimes(0)).toThrow();
  });
  it("conserva una imagen en la siguiente pregunta y el contexto de los momentos", () => {
    const history: Msg[] = [
      { id: 1, role: "user", content: "Mira", createdAt: 1, images: ["foto"], visualContext: "Momento 1 s" },
      { id: 2, role: "assistant", content: "Veo una taza", createdAt: 2 },
      { id: 3, role: "user", content: "¿De qué color?", createdAt: 3 },
    ];
    expect(requestMessages(history)[0]).toEqual({ role: "user", content: "Mira\nMomento 1 s", images: ["foto"] });
  });
  it("prioriza las imágenes recientes sin enviar más de doce ni fingir acceso a las anteriores", () => {
    const history: Msg[] = [1, 2].map((id) => ({ id, role: "user", content: "Video", createdAt: id, images: Array(8).fill("imagen") }));
    const request = requestMessages(history);
    expect(request[0]?.images).toBeUndefined();
    expect(request[0]?.content).toContain("pide reenviarlas");
    expect(request[1]?.images).toHaveLength(8);
  });
});

describe("Criterio preciso y velocidad", () => {
  it("usa razonamiento adicional para cálculos y análisis", () => {
    expect(reasoningEffort("Calcula 24 * 7")).toBe("medium");
    expect(reasoningEffort("Analiza esta contradicción")).toBe("medium");
    expect(reasoningEffort("Qué ves", true)).toBe("medium");
  });
  it("mantiene ágiles los saludos y el conocimiento general sencillo", () => {
    expect(reasoningEffort("Hola, soy de Colombia")).toBe("low");
    expect(reasoningEffort("¿Cuál es la capital de Australia?")).toBe("medium");
  });
});