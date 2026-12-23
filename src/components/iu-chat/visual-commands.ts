import type { WinterCommand } from "./commands";
import { DEFAULT_CAMERA_FACING, nextCameraFacing, type CameraFacing } from "./media";

export type VisualState = { source: "camera" | "screen"; live: boolean; facing: CameraFacing };
export type VisualAction = { kind: "camera"; facing: CameraFacing; live: boolean } | { kind: "screen" } | { kind: "stop" };

export function visualCommandAction(command: WinterCommand, state: VisualState): VisualAction | null {
  switch (command) {
    case "camera-off": case "screen-off": case "live-off": case "visual-off": return { kind: "stop" };
    case "screen-on": return { kind: "screen" };
    case "camera-on": return { kind: "camera", facing: DEFAULT_CAMERA_FACING, live: false };
    case "live-on": return { kind: "camera", facing: DEFAULT_CAMERA_FACING, live: true };
    case "visual-on": return state.source === "screen" ? { kind: "screen" } : { kind: "camera", facing: DEFAULT_CAMERA_FACING, live: state.live };
    case "camera-flip": return { kind: "camera", facing: nextCameraFacing(state.facing), live: state.live };
    default: return null;
  }
}