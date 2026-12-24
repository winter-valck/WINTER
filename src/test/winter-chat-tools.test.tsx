import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { IuChat } from "@/components/iu-chat/IuChat";

beforeEach(() => {
  Object.defineProperty(HTMLElement.prototype, "scrollTo", { configurable: true, value: vi.fn() });
});
afterEach(() => {
  cleanup();
  Reflect.deleteProperty(HTMLElement.prototype, "scrollTo");
  vi.unstubAllGlobals();
});

describe("Herramientas del chat", () => {
  it("oculta las herramientas y conserva el contexto al limpiar la vista", async () => {
    vi.stubGlobal("Audio", class {
      src = "";
      pause() {}
      play() { return Promise.resolve(); }
    });
    const fetchChat = vi.fn(async () => new Response("Entendido."));
    vi.stubGlobal("fetch", fetchChat);
    render(<IuChat open onOpenChange={vi.fn()} onMode={vi.fn()} height={650} onHeight={vi.fn()} maxHeight={800} minHeight={230} inCall={false} levelRef={{ current: null }} onCallEnd={vi.fn()} />);
    expect(screen.queryByRole("button", { name: "Cámara" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Mostrar herramientas" }));
    for (const name of ["Cámara", "Foto", "Archivos", "Compartir pantalla", "Live"]) {
      expect(screen.getByRole("button", { name })).toBeInTheDocument();
    }
    expect(screen.queryByRole("button", { name: "Vídeo" })).not.toBeInTheDocument();
    const input = screen.getByRole("textbox", { name: "Mensaje" });
    fireEvent.change(input, { target: { value: "Winter, apaga la voz" } });
    fireEvent.keyDown(input, { key: "Enter" });
    await waitFor(() => expect(screen.getByText("Mi voz está silenciada.")).toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: "Ocultar herramientas" }));
    fireEvent.change(input, { target: { value: "Mi palabra es luna" } });
    fireEvent.keyDown(input, { key: "Enter" });
    await waitFor(() => expect(screen.getByText("Entendido.")).toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: "Buscar en el chat" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Buscar palabras en el chat" }), { target: { value: "luna" } });
    expect(screen.getByText("luna", { selector: "mark" })).toBeInTheDocument();
    const trash = screen.getByRole("button", { name: "Limpiar chat, pulsa dos veces" });
    fireEvent.click(trash);
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    fireEvent.click(trash);
    fireEvent.click(screen.getByRole("button", { name: "Eliminar chat" }));
    expect(screen.queryByText("Mi palabra es luna")).not.toBeInTheDocument();
    fireEvent.change(input, { target: { value: "¿Cuál era mi palabra?" } });
    fireEvent.keyDown(input, { key: "Enter" });
    await waitFor(() => expect(fetchChat).toHaveBeenCalledTimes(2));
    const options = fetchChat.mock.calls[1] as unknown as [string, RequestInit];
    expect(JSON.parse(String(options[1].body)).messages).toEqual(expect.arrayContaining([
      expect.objectContaining({ role: "user", content: "Mi palabra es luna" }),
    ]));
  });
});
