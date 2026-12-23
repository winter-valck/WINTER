// Prepared narration is filled after generation, never generated during playback.
export const INTRO_AUDIO_URL = "";
export const INTRO_CUES = [0, 24.607958, 36.418, 49.344042, 65.875542, 80.936542];
export function sceneAtTime(time: number, cues = INTRO_CUES) {
  let scene = 0;
  for (let i = 1; i < cues.length; i++) if (time >= cues[i]!) scene = i;
  return scene;
}
