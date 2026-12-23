// Browser-only helpers that turn screen, camera, video and files into things Winter can read.
const MAX_IMAGE = 1600;
const MAX_VIDEO = 1280;

export type CameraFacing = "user" | "environment";
export const DEFAULT_CAMERA_FACING: CameraFacing = "environment";
export const nextCameraFacing = (facing: CameraFacing): CameraFacing => facing === "environment" ? "user" : "environment";

export function attachmentsFit(items: { kind: string; frames?: string[] }[]): boolean {
  return items.length <= 4 && items.reduce((sum, item) => sum + (item.frames?.length ?? (item.kind === "image" ? 1 : 0)), 0) <= 12;
}

function canvasFrom(source: CanvasImageSource, w: number, h: number, max = MAX_IMAGE, quality = 0.88): string {
  if (!w || !h) throw new Error("La imagen todavía no está lista.");
  const k = Math.min(1, max / Math.max(w, h));
  const c = document.createElement("canvas");
  c.width = Math.round(w * k);
  c.height = Math.round(h * k);
  c.getContext("2d")?.drawImage(source, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", quality);
}

export function frameFromVideoEl(v: HTMLVideoElement, highDetail = true): string {
  return highDetail ? canvasFrom(v, v.videoWidth, v.videoHeight) : canvasFrom(v, v.videoWidth, v.videoHeight, MAX_VIDEO, 0.82);
}

export async function imageFileToDataUrl(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return canvasFrom(img, img.naturalWidth, img.naturalHeight);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function videoSampleTimes(duration: number): number[] {
  if (!Number.isFinite(duration) || duration <= 0) throw new Error("Duración de video no válida.");
  const count = Math.min(8, Math.max(2, Math.ceil(duration / 2)));
  return Array.from({ length: count }, (_, i) => duration * (i + 0.5) / count);
}

export async function videoFileToFrames(file: File): Promise<{ frames: string[]; times: number[]; duration: number }> {
  if (file.size > 80_000_000) throw new Error("El video supera 80 MB. Envía un clip más corto.");
  const url = URL.createObjectURL(file);
  const v = document.createElement("video");
  try {
    v.muted = true;
    v.playsInline = true;
    await new Promise<void>((res, rej) => {
      v.onloadeddata = () => res();
      v.onerror = () => rej(new Error("Tu navegador no puede leer este video. Prueba MP4."));
      v.src = url;
    });
    const duration = v.duration;
    const times = videoSampleTimes(duration);
    const frames: string[] = [];
    for (const time of times) {
      await new Promise<void>((res, rej) => {
        v.onseeked = () => res();
        v.onerror = () => rej(new Error("No pude leer un momento del video."));
        v.currentTime = time;
      });
      frames.push(frameFromVideoEl(v, false));
    }
    return { frames, times, duration };
  } finally {
    v.removeAttribute("src");
    v.load();
    URL.revokeObjectURL(url);
  }
}

export async function captureScreen(): Promise<string> {
  const stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
  try {
    const v = document.createElement("video");
    v.muted = true;
    v.srcObject = stream;
    await v.play();
    await new Promise((r) => setTimeout(r, 300));
    return frameFromVideoEl(v);
  } finally {
    stream.getTracks().forEach((t) => t.stop());
  }
}
