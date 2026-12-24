import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { WinterSetup, browserCapabilities } from "@/components/iu-intro/WinterSetup";

afterEach(cleanup);

describe("Configuración de Winter", () => {
  it("permite elegir idioma, modo y voz antes de entrar", () => {
    const finish = vi.fn();
    render(<WinterSetup onFinish={finish} onBack={vi.fn()} />);
    fireEvent.change(screen.getByLabelText("Idioma de respuestas"), { target: { value: "en" } });
    fireEvent.click(screen.getByRole("button", { name: /Explorar a Winter/ }));
    fireEvent.click(screen.getByRole("button", { name: "Continuar" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Leer las respuestas en voz alta" }));
    fireEvent.click(screen.getByRole("button", { name: "Continuar" }));
    fireEvent.click(screen.getByRole("button", { name: "Empezamos" }));
    expect(finish).toHaveBeenCalledWith({ entry: "explore", voice: false, language: "en" });
  });
  it("informa de las capacidades sin solicitar permisos", () => {
    expect(browserCapabilities()).toEqual({
      microphone: expect.any(Boolean), camera: expect.any(Boolean),
      screen: expect.any(Boolean), speech: expect.any(Boolean),
    });
    const back = vi.fn();
    render(<WinterSetup onFinish={vi.fn()} onBack={back} />);
    fireEvent.click(screen.getByRole("button", { name: "Atrás" }));
    expect(back).toHaveBeenCalledOnce();
  });
});
