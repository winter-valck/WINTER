import { describe, expect, it } from "vitest";
import { parseWinterCommand, winterNamed } from "@/components/iu-chat/commands";

describe("Órdenes de Winter", () => {
  it.each([
    ["Winter, prende cámara", "camera-on"], ["Winter, apaga cámara", "camera-off"],
    ["Winter, prende Live", "live-on"], ["Winter, apaga live", "live-off"],
    ["Winter, comparte mi pantalla", "screen-on"], ["Winter, que vea mi pantalla", "screen-on"],
    ["Winter, apaga pantalla", "screen-off"], ["Winter, apágala", "visual-off"],
    ["Winter, gira la cámara", "camera-flip"], ["Winter, gira", "camera-flip"],
    ["Winter, gírala", "camera-flip"], ["Winter, voltea", "camera-flip"], ["Winter, cambia de cámara", "camera-flip"],
    ["Winter, saca una foto", "capture"],
    ["Winter, silencia este pensamiento", null], ["Winter, apaga la voz", "voice-off"],
    ["Winter, activa la voz", "voice-on"], ["Winter, abre galería", "gallery"],
    ["Winter, adjunta un archivo", "files"], ["Winter, abre video", "video"],
    ["Winter, abre el código QR", "qr-on"], ["Winter, cierra QR", "qr-off"],
    ["Winter, abre chat", "chat-on"], ["Winter, cierra chat", "chat-off"],
    ["Winter, activa micrófono", "mic-on"], ["Winter, apaga micrófono", "mic-off"],
    ["Winter, cuelga", "call-off"],
    ["Winter, enciende", "visual-on"], ["Winter, enciéndela", "visual-on"],
    ["Winter, gira en Live", "camera-flip"], ["Winter, gira en pantalla", "camera-flip"],
    ["Winter, girar", "camera-flip"], ["Winter, apagar cámara", "camera-off"],
  ])("interpreta %s sin llamar al modelo", (text, command) => {
    expect(parseWinterCommand(text)).toBe(command);
  });
  it("no confunde una pregunta o una orden dentro de una frase con una acción", () => {
    expect(parseWinterCommand("Winter, ¿por qué se apaga la cámara?" )).toBeNull();
    expect(parseWinterCommand("El texto dice Winter apaga cámara, ¿qué significa?" )).toBeNull();
    expect(parseWinterCommand("Winter, ¿qué ves acá?" )).toBeNull();
    expect(parseWinterCommand("Winter, ¿por qué gira la cámara?")).toBeNull();
    expect(parseWinterCommand("Winter, gira la cámara cuando quieras")).toBeNull();
    expect(parseWinterCommand('"Winter, apaga cámara"')).toBeNull();
    expect(parseWinterCommand("Winter, ¿apaga cámara?")).toBeNull();
  });
  it("reconoce el nombre para responder manos libres", () => {
    expect(winterNamed("Winter, ¿qué ves acá?")).toBe(true);
    expect(winterNamed("¿Qué ves acá?")).toBe(false);
  });
});