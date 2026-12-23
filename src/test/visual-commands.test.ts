import { describe, expect, it } from "vitest";
import { visualCommandAction } from "@/components/iu-chat/visual-commands";

describe("Órdenes visuales desde cualquier modo", () => {
  const modes = [
    { source: "camera", live: false, facing: "environment" },
    { source: "camera", live: true, facing: "environment" },
    { source: "screen", live: true, facing: "environment" },
  ] as const;
  it.each(modes)("gira desde $source con Live=$live", (state) => {
    expect(visualCommandAction("camera-flip", state)).toEqual({ kind: "camera", facing: "user", live: state.live });
  });
  it.each(modes)("enciende cámara trasera desde $source con Live=$live", (state) => {
    expect(visualCommandAction("camera-on", state)).toEqual({ kind: "camera", facing: "environment", live: false });
  });
  it.each(modes)("enciende Live desde $source con Live=$live", (state) => {
    expect(visualCommandAction("live-on", state)).toEqual({ kind: "camera", facing: "environment", live: true });
  });
  it.each(["camera-off", "screen-off", "live-off", "visual-off"] as const)("%s detiene también una pantalla compartida", (command) => {
    expect(visualCommandAction(command, { source: "screen", live: true, facing: "user" })).toEqual({ kind: "stop" });
  });
  it("enciende de nuevo la pantalla cuando es el último modo", () => {
    expect(visualCommandAction("visual-on", { source: "screen", live: true, facing: "user" })).toEqual({ kind: "screen" });
  });
  it("enciende de nuevo Live cuando es el último modo", () => {
    expect(visualCommandAction("visual-on", { source: "camera", live: true, facing: "user" })).toEqual({ kind: "camera", facing: "environment", live: true });
  });
});