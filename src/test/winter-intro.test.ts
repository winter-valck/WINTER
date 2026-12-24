import { describe, expect, it } from "vitest";
import { INTRO_SCENES } from "../components/iu-intro/intro";

describe("La presentación única de Winter", () => {
  it("presenta una sola historia y termina invitando a comenzar", () => {
    expect(INTRO_SCENES).toHaveLength(1);
    expect(INTRO_SCENES.every((scene) => scene.narration.length <= 1200)).toBe(true);
    expect(INTRO_SCENES[0]?.title).toContain("Hola, soy Winter");
    expect(INTRO_SCENES[0]?.narration).toContain("¿Empezamos?");
    expect(INTRO_SCENES[0]?.narration).toContain("tareas complicadas");
    expect(INTRO_SCENES[0]?.narration).toContain("momentos personales");
  });
});
