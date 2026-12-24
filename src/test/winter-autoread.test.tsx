import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { IuChat } from "@/components/iu-chat/IuChat";
import { COMMAND_HELP_TEXT } from "@/components/iu-chat/command-help";

let requested: string[];
let played: string[];
let blobs: WeakMap<Blob, string>;
let urls: Map<string, string>;

class TestAudio {
  src = "";
  paused = true;
  ended = false;
  onended: (() => void) | null = null;
  onerror: (() => void) | null = null;
  pause() { this.paused = true; }
  play() {
    this.paused = false;
    const text = urls.get(this.src);
    if (text) {
      played.push(text);
      queueMicrotask(() => { this.ended = true; this.onended?.(); });
    }
    return Promise.resolve();
  }
}

function mount(inCall = false) {
  return render(<IuChat open onOpenChange={vi.fn()} onMode={vi.fn()} height={650} onHeight={vi.fn()} maxHeight={800} minHeight={230} inCall={inCall} levelRef={{ current: null }} onCallEnd={vi.fn()} />);
}

function sendText(text: string) {
  const input = screen.getByRole("textbox", { name: "Mensaje" });
  fireEvent.change(input, { target: { value: text } });
  fireEvent.keyDown(input, { key: "Enter" });
}

beforeEach(() => {
  requested = []; played = []; blobs = new WeakMap(); urls = new Map();
  Object.defineProperty(HTMLElement.prototype, "scrollTo", { configurable: true, value: vi.fn() });
  vi.stubGlobal("Audio", TestAudio);
  vi.stubGlobal("fetch", vi.fn(async (_url: string, options: RequestInit) => {
    const { text } = JSON.parse(String(options.body)) as { text: string };
    requested.push(text);
    const blob = new Blob([text]); blobs.set(blob, text);
    return { ok: true, blob: async () => blob };
  }));
  vi.spyOn(URL, "createObjectURL").mockImplementation((blob) => {
    const url = `blob:test-${urls.size}`; urls.set(url, blobs.get(blob as Blob) ?? ""); return url;
  });
  vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
});
afterEach(() => { cleanup(); Reflect.deleteProperty(HTMLElement.prototype, "scrollTo"); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe("Lectura automática de Winter", () => {
  it("lee toda la guía al abrirla, en orden y sin un segundo toque", async () => {
    mount();
    sendText("¿Cuáles son tus comandos?");
    await waitFor(() => expect(played.join(" ")).toBe(COMMAND_HELP_TEXT));
    expect(requested).toEqual(played);
    expect(screen.getByRole("button", { name: "Escuchar comandos" })).toBeInTheDocument();
  });
  it("lee toda la guía cuando se pide por mensaje", async () => {
    mount();
    fireEvent.change(screen.getByRole("textbox", { name: "Mensaje" }), { target: { value: "¿Cuáles son tus comandos?" } });
    fireEvent.keyDown(screen.getByRole("textbox", { name: "Mensaje" }), { key: "Enter" });
    await waitFor(() => expect(played.join(" ")).toBe(COMMAND_HELP_TEXT));
    expect(screen.getByRole("article", { name: "Respuesta de Winter" })).toHaveTextContent("Las preguntas o frases citadas no ejecutan acciones.");
  });
  it("respeta el silencio voluntario al abrir los comandos", async () => {
    mount();
    sendText("Winter, apaga la voz");
    sendText("¿Cuáles son tus comandos?");
    expect(screen.getByRole("button", { name: "Escuchar comandos" })).toBeInTheDocument();
    expect(requested).toEqual([]);
    expect(played).toEqual([]);
  });
  it("prepara y lee la primera frase antes de acabar la respuesta y lee el resto una sola vez", async () => {
    const speechFetch = fetch;
    let finish: (() => void) | undefined;
    vi.stubGlobal("fetch", vi.fn(async (url: string, options: RequestInit) => {
      if (url === "/api/speech") return speechFetch(url, options);
      return new Response(new ReadableStream({ start(controller) {
        controller.enqueue(new TextEncoder().encode("Escucho tu idea. "));
        finish = () => { controller.enqueue(new TextEncoder().encode("Comparo los riesgos y te doy mi opinión")); controller.close(); };
      } }));
    }));
    mount();
    fireEvent.change(screen.getByRole("textbox", { name: "Mensaje" }), { target: { value: "Opina sobre mi idea" } });
    fireEvent.keyDown(screen.getByRole("textbox", { name: "Mensaje" }), { key: "Enter" });
    await waitFor(() => expect(played).toEqual(["Escucho tu idea."]));
    expect(screen.getByRole("article", { name: "Respuesta de Winter" })).not.toHaveTextContent("Comparo");
    await act(async () => finish?.());
    await waitFor(() => expect(played).toEqual(["Escucho tu idea.", "Comparo los riesgos y te doy mi opinión"]));
    expect(requested).toEqual(played);
  });
  it("reanuda la escucha inmediatamente tras silenciar la voz en llamada", async () => {
    const recognizers: Recognition[] = [];
    class Recognition {
      onresult: ((event: { resultIndex: number; results: { 0: { transcript: string }; length: number; isFinal: boolean }[] }) => void) | null = null;
      start() { recognizers.push(this); }
      stop() {}
      abort() {}
    }
    vi.stubGlobal("SpeechRecognition", Recognition);
    mount(true);
    expect(recognizers).toHaveLength(1);
    await act(async () => recognizers[0]?.onresult?.({ resultIndex: 0, results: [{ 0: { transcript: "Winter, apaga la voz" }, length: 1, isFinal: true }] }));
    expect(recognizers).toHaveLength(2);
    sendText("¿Cuáles son tus comandos?");
    expect(screen.getByRole("button", { name: "Escuchar comandos" })).toBeInTheDocument();
    expect(requested).toEqual([]);
  });
});
