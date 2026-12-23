import { describe, expect, it } from "vitest";
import { sceneAtTime } from "../components/iu-intro/narration";

describe("Narración continua", () => {
  it("cambia exactamente al terminar una escena, sin espera", () => {
    expect(sceneAtTime(9.999, [0, 10, 20])).toBe(0);
    expect(sceneAtTime(10, [0, 10, 20])).toBe(1);
    expect(sceneAtTime(20, [0, 10, 20])).toBe(2);
  });
  it("reinicia desde cero después de la última escena", () => {
    expect(sceneAtTime(30, [0, 10, 20])).toBe(2);
    expect(sceneAtTime(0, [0, 10, 20])).toBe(0);
  });
});
