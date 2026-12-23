import { describe, expect, it } from "vitest";
import { winterSpeechRequest } from "@/lib/winter-speech";
import { COMMAND_HELP, asksForCommands } from "@/components/iu-chat/command-help";
import { parseWinterCommand } from "@/components/iu-chat/commands";

describe("Voz de Winter", () => {
  it("mantiene el texto pronunciado separado de las instrucciones de voz", () => {
    const text = "Aquí contigo. ¿Cómo te fue hoy?";
    const request = winterSpeechRequest(text);
    expect(request.contents.at(-1)).toEqual({ role: "user", parts: [{ text }] });
    expect(request.contents[0]?.parts[0]?.text).not.toContain("Eres Winter");
    expect(request.generationConfig.speechConfig.languageCode).toBe("es-CO");
  });
});

describe("Comandos en el chat", () => {
  it.each(COMMAND_HELP.flatMap((group) => group.phrases))("la ayuda ofrece una orden que Winter reconoce: $text", ({text, command}) => {
    expect(parseWinterCommand(text)).toBe(command);
  });
  it.each(["¿Cuáles son tus comandos?", "Winter, muéstrame tus comandos", "comandos"])("reconoce solicitudes de ayuda: %s", (text) => {
    expect(asksForCommands(text)).toBe(true);
  });
  it("no confunde preguntas cotidianas ni citas con ayuda", () => {
    expect(asksForCommands("¿Cómo estuviste o qué hacías?")).toBe(false);
    expect(asksForCommands('El texto dice "comandos"')).toBe(false);
  });
});
