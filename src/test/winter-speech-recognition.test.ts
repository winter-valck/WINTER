import { describe, expect, it } from "vitest";
import { parseWinterCommand, winterNamed } from "@/components/iu-chat/commands";

describe("Reconocimiento tolerante de órdenes habladas", () => {
  it.each([
    ["Winter, apaga like", "live-off"],
    ["Winter, apaga life", "live-off"],
    ["Winter, apaga light", "live-off"],
    ["Winter, apaga el laif", "live-off"],
    ["Winter, apaga el laiv", "live-off"],
    ["Winter, apaga liv", "live-off"],
    ["Winter, apaga leave", "live-off"],
    ["Winter, apaga alive", "live-off"],
    ["Winter, apaga envivo", "live-off"],
    ["Winter, apaga el modo en vivo", "live-off"],
    ["Oye Winter, apaga el live ahora", "live-off"],
    ["Winter, apagq life", "live-off"],
    ["Winter, turn off live", "live-off"],
    ["Winter, prende laif", "live-on"],
    ["Winter, activa transmisión en vivo", "live-on"],
    ["Winter, turn on life", "live-on"],
    ["Winter, apaga kamera", "camera-off"],
    ["Winter, apaga cama ra", "camera-off"],
    ["Winter, prende camra", "camera-on"],
    ["Winter, turn on camera", "camera-on"],
    ["Winter, cambia a la otra cámara", "camera-flip"],
    ["Winter, invierte la kamera", "camera-flip"],
    ["Winter, gira en laif", "camera-flip"],
    ["Winter, usa la otra cámara", "camera-flip"],
    ["Winter, toma una foto", "capture"],
    ["Winter, captura imagen", "capture"],
    ["Winter, take a picture", "capture"],
    ["Winter, captura", "capture"],
    ["Winter, share my screen", "screen-on"],
    ["Winter, deja de compartir mi pantalla", "screen-off"],
    ["Winter, quiero que veas mi pantalla", "screen-on"],
    ["Winter, apaga screen", "screen-off"],
    ["Winter, apaga panatlla", "screen-off"],
    ["Winter, silencia tu voz", "voice-off"],
    ["Winter, mute voice", "voice-off"],
    ["Winter, activa sound", "voice-on"],
    ["Winter, apaga audio", "voice-off"],
    ["Winter, abre chad", "chat-on"],
    ["Winter, close chat", "chat-off"],
    ["Winter, open chat", "chat-on"],
    ["Winter, muestra código cu erre", "qr-on"],
    ["Winter, open qr code", "qr-on"],
    ["Winter, cierra qr", "qr-off"],
    ["Winter, abre galery", "gallery"],
    ["Winter, muestra fotos", "gallery"],
    ["Winter, open gallery", "gallery"],
    ["Winter, anexa un documento", "files"],
    ["Winter, attach a file", "files"],
    ["Winter, sube archivo", "files"],
    ["Winter, abre clip", "video"],
    ["Winter, adjunta video", "video"],
    ["Winter, apaga micro", "mic-off"],
    ["Winter, silencia mike", "mic-off"],
    ["Winter, turn off microphone", "mic-off"],
    ["Winter, activa dictado", "mic-on"],
    ["Winter, hang up", "call-off"],
    ["Winter, end the call", "call-off"],
    ["Winter, finaliza la llamada", "call-off"],
    ["Winter, apaga la", "visual-off"],
    ["Winter, enciéndelo", "visual-on"],
  ])("interpreta «%s» como %s", (text, command) => {
    expect(parseWinterCommand(text)).toBe(command);
  });

  it.each([
    ["Winther, apaga el laif", "live-off"],
    ["Winter, enciende la webcam", "camera-on"],
    ["Winter, apaga la cam", "camera-off"],
    ["Winter, flip camera", "camera-flip"],
    ["Winter, switch camera", "camera-flip"],
    ["Winter, gira la camra", "camera-flip"],
    ["Winter, stop screen sharing", "screen-off"],
    ["Winter, muestra el monitor", "screen-on"],
    ["Winter, activa speech", "voice-on"],
    ["Winter, abre el álbum", "gallery"],
    ["Winter, corta la llamada", "call-off"],
  ])("reconoce sinónimos y errores adicionales en «%s»", (text, command) => {
    expect(parseWinterCommand(text)).toBe(command);
  });

  it("mantiene bloqueadas las preguntas, citas y frases incompletas", () => {
    expect(parseWinterCommand("Winter, ¿puedes apagar live?")).toBeNull();
    expect(parseWinterCommand("'Winter, apaga live'")).toBeNull();
    expect(parseWinterCommand("El texto dice Winter apaga live")).toBeNull();
    expect(parseWinterCommand("Winter, apaga la cámara cuando quieras")).toBeNull();
    expect(parseWinterCommand("Winter, mira la cámara")).toBeNull();
    expect(parseWinterCommand("Winter, apaga la luz")).toBeNull();
    expect(parseWinterCommand("Winter, apaga la tele")).toBeNull();
    expect(parseWinterCommand("Winter, me gusta la vida")).toBeNull();
  });

  it("reconoce más transcripciones del nombre sin activar palabras comunes", () => {
    expect(winterNamed("Oye Wintar, ¿qué hora es?")).toBe(true);
    expect(winterNamed("Win ter, ¿cómo estás?")).toBe(true);
    expect(winterNamed("Hace mucho viento")).toBe(false);
  });
});
