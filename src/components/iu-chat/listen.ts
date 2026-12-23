// Robust speech-to-text on top of the Web Speech API, tuned for phones.
// - Keeps listening across the browser's own short pauses (restarts the recognizer)
// - Only finishes after a real silence, so words are never cut midway
// - Android Chrome duplicates results in continuous mode, so there it runs one-shot and restarts
import { parseWinterCommand } from "./commands";

type Alt = { transcript: string };
type Result = ArrayLike<Alt> & { isFinal: boolean };
type Rec = {
  lang: string; interimResults: boolean; continuous: boolean; maxAlternatives: number;
  onresult: ((e: { resultIndex: number; results: ArrayLike<Result> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  start: () => void; stop: () => void; abort: () => void;
};

export const isMobile = () => typeof navigator !== "undefined" && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
const isAndroid = () => typeof navigator !== "undefined" && /Android/i.test(navigator.userAgent);

type Opts = {
  lang?: string;
  silenceMs?: number;
  onInterim?: (text: string) => void;
  onFinal: (text: string) => void;
  onError?: (kind: "denied" | "unsupported") => void;
};

export function startListening({ lang = "es-CO", silenceMs, onInterim, onFinal, onError }: Opts) {
  const w = window as unknown as Record<string, (new () => Rec) | undefined>;
  const Ctor = w["SpeechRecognition"] ?? w["webkitSpeechRecognition"];
  if (!Ctor) { onError?.("unsupported"); return { stop: () => {} }; }
  const silence = silenceMs ?? (isMobile() ? 800 : 650);
  let committed = "";
  let current = "";
  let done = false;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let rec: Rec | null = null;
  let restart: ReturnType<typeof setTimeout> | null = null;
  const clearTimers = () => { if (timer) clearTimeout(timer); if (restart) clearTimeout(restart); };

  const join = (a: string, b: string) => [a.trim(), b.trim()].filter(Boolean).join(" ");
  const finish = () => {
    if (done) return;
    done = true;
    clearTimers();
    const text = join(committed, current);
    try { rec?.stop(); } catch { /* ignore */ }
    onFinal(text);
  };
  const arm = () => { if (timer) clearTimeout(timer); timer = setTimeout(finish, silence); };

  const run = () => {
    if (done) return;
    const r = new Ctor();
    r.lang = lang; r.interimResults = true; r.maxAlternatives = 1;
    r.continuous = !isAndroid();
    r.onresult = (e) => {
      if (done) return;
      let finals = ""; let interim = "";
      // Results include earlier final segments: preserve them when the next word arrives.
      for (let i = 0; i < e.results.length; i++) {
        const res = e.results[i];
        const t = res?.[0]?.transcript ?? "";
        if (res?.isFinal) finals = join(finals, t); else interim = join(interim, t);
      }
      current = join(finals, interim);
      onInterim?.(join(committed, current));
      if (!interim && parseWinterCommand(join(committed, finals))) { finish(); return; }
      arm();
    };
    r.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") { done = true; clearTimers(); onError?.("denied"); }
    };
    r.onend = () => {
      if (done) return;
      committed = join(committed, current); current = "";
      restart = setTimeout(run, isMobile() ? 120 : 60); // the browser ended on its own: keep listening
    };
    rec = r;
    try { r.start(); } catch { restart = setTimeout(run, 300); }
  };
  run();

  return {
    stop: () => { done = true; clearTimers(); try { rec?.abort(); } catch { /* ignore */ } },
    finish,
  };
}
