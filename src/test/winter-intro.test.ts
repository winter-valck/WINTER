import { describe, expect, it } from "vitest";
import {
  hasSeenIntroduction,
  INTRO_SCENES,
} from "../components/iu-intro/intro";

describe("Winter's first welcome", () => {
  it("shows the presentation to a new visitor", () => {
    expect(hasSeenIntroduction("")).toBe(false);
  });
  it("does not show the presentation again after it was seen", () => {
    expect(hasSeenIntroduction("theme=dark; winter_introduction_seen=1; other=ok")).toBe(true);
  });
  it("does not mistake another preference for completion", () => {
    expect(hasSeenIntroduction("not_winter_introduction_seen=1; winter_introduction_seen=0")).toBe(
      false,
    );
  });
  it("covers Winter's real capabilities in six essential moments", () => {
    expect(INTRO_SCENES).toHaveLength(6);
    expect(INTRO_SCENES.every((scene) => scene.narration.length <= 1200)).toBe(true);
  });
});
