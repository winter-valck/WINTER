import { afterEach, expect, it, vi } from "vitest";
import { startListening } from "@/components/iu-chat/listen";

type SpeechEvent = { resultIndex: number; results: Array<{ 0: { transcript: string }; length: number; isFinal: boolean }> };
let emit: ((event: SpeechEvent) => void) | null = null;
class Recognition {
  onresult: ((event: SpeechEvent) => void) | null = null;
  start() { emit = (event) => this.onresult?.(event); }
  stop() {}
  abort() {}
}
afterEach(() => { Reflect.deleteProperty(window, "SpeechRecognition"); emit = null; vi.useRealTimers(); });

it("ejecuta una orden final de apagar sin esperar el silencio", () => {
  Object.defineProperty(window, "SpeechRecognition", { configurable: true, value: Recognition });
  const onFinal = vi.fn();
  const listener = startListening({ onFinal });
  emit?.({ resultIndex: 0, results: [{ 0: { transcript: "Winter, apaga cámara" }, length: 1, isFinal: true }] });
  expect(onFinal).toHaveBeenCalledWith("Winter, apaga cámara");
  listener.stop();
});

it("ejecuta de inmediato una variante mal transcrita de Live", () => {
  Object.defineProperty(window, "SpeechRecognition", { configurable: true, value: Recognition });
  const onFinal = vi.fn();
  const listener = startListening({ onFinal });
  emit?.({ resultIndex: 0, results: [{ 0: { transcript: "Winter, apaga el laif" }, length: 1, isFinal: true }] });
  expect(onFinal).toHaveBeenCalledWith("Winter, apaga el laif");
  listener.stop();
});

it("no ejecuta una orden de giro mientras el reconocimiento es provisional", () => {
  Object.defineProperty(window, "SpeechRecognition", { configurable: true, value: Recognition });
  const onFinal = vi.fn();
  const listener = startListening({ onFinal });
  emit?.({ resultIndex: 0, results: [{ 0: { transcript: "Winter, gira" }, length: 1, isFinal: false }] });
  expect(onFinal).not.toHaveBeenCalled();
  listener.stop();
});

it("no procesa órdenes que lleguen después de detener el micrófono", () => {
  Object.defineProperty(window, "SpeechRecognition", { configurable: true, value: Recognition });
  const onFinal = vi.fn();
  const onInterim = vi.fn();
  const listener = startListening({ onFinal, onInterim });
  listener.stop();
  emit?.({ resultIndex: 0, results: [{ 0: { transcript: "Winter, apaga cámara" }, length: 1, isFinal: true }] });
  expect(onFinal).not.toHaveBeenCalled();
  expect(onInterim).not.toHaveBeenCalled();
});

it("entrega la frase tras 650 ms de silencio sin cortar palabras nuevas", () => {
  vi.useFakeTimers();
  Object.defineProperty(window, "SpeechRecognition", { configurable: true, value: Recognition });
  const onFinal = vi.fn();
  const listener = startListening({ onFinal });
  emit?.({ resultIndex: 0, results: [{ 0: { transcript: "Winter, mi proyecto" }, length: 1, isFinal: false }] });
  vi.advanceTimersByTime(600);
  expect(onFinal).not.toHaveBeenCalled();
  emit?.({ resultIndex: 0, results: [{ 0: { transcript: "Winter, mi proyecto es de cocina" }, length: 1, isFinal: true }] });
  vi.advanceTimersByTime(649);
  expect(onFinal).not.toHaveBeenCalled();
  vi.advanceTimersByTime(1);
  expect(onFinal).toHaveBeenCalledExactlyOnceWith("Winter, mi proyecto es de cocina");
  listener.stop();
});

it("cancela el silencio pendiente al detener la escucha", () => {
  vi.useFakeTimers();
  Object.defineProperty(window, "SpeechRecognition", { configurable: true, value: Recognition });
  const onFinal = vi.fn();
  const listener = startListening({ onFinal });
  emit?.({ resultIndex: 0, results: [{ 0: { transcript: "Winter, quería contarte algo" }, length: 1, isFinal: false }] });
  listener.stop();
  vi.advanceTimersByTime(1000);
  expect(onFinal).not.toHaveBeenCalled();
});
