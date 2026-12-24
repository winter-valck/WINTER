import { useEffect, useRef, useState, type TouchEvent } from "react";
import {
  ArrowRight,
  Camera,
  Command,
  FileUp,
  Hand,
  Image,
  MessageCircle,
  MonitorUp,
  Pause,
  Phone,
  Play,
  QrCode,
  ShieldCheck,
  Volume2,
  VolumeX,
  type LucideIcon,
} from "lucide-react";
import type { OrbMode } from "../iu-orb/orb-scene";
import {
  INTRO_COOKIE,
  INTRO_SCENES,
  type IntroDetail,
} from "./intro";

import { INTRO_AUDIO_URL, INTRO_CUES, sceneAtTime } from "./narration";

const DETAIL_ICONS: Record<IntroDetail["icon"], LucideIcon> = {
  message: MessageCircle,
  voice: Volume2,
  phone: Phone,
  camera: Camera,
  live: Image,
  screen: MonitorUp,
  command: Command,
  attachment: FileUp,
  qr: QrCode,
  shield: ShieldCheck,
  touch: Hand,
  chat: MessageCircle,
};

type Props = {
  onFinish: () => void;
  onMode: (mode: OrbMode) => void;
  levelRef: { current: number | null };
};

export function WinterIntro({ onFinish, onMode, levelRef }: Props) {
  const [started, setStarted] = useState(false);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(false);
  const [finished, setFinished] = useState(false);
  const [progress, setProgress] = useState(0);
  const [notice, setNotice] = useState("");
  const [ready, setReady] = useState(false);
  const [voiceUnavailable, setVoiceUnavailable] = useState(false);
  const audio = useRef<HTMLAudioElement | null>(null);
  const graph = useRef<{ ctx: AudioContext; analyser: AnalyserNode } | null>(null);
  const pausedRef = useRef(false);
  const mutedRef = useRef(false);
  const fallbackVoice = useRef<SpeechSynthesisUtterance | null>(null);
  const fallbackRun = useRef(0);
  const touchStart = useRef<number | null>(null);
  const scene = INTRO_SCENES[index]!;

  const remember = () => {
    const secure = location.protocol === "https:" ? "; Secure; SameSite=None; Partitioned" : "; SameSite=Lax";
    document.cookie = `${INTRO_COOKIE}=1; Path=/; Max-Age=34560000${secure}`;
  };
  const enter = () => {
    remember();
    fallbackRun.current++;
    audio.current?.pause();
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    onMode("idle");
    levelRef.current = null;
    onFinish();
  };

  // Load one prepared recording before the click; scene changes never fetch or restart it.
  useEffect(() => {
    const element = new Audio();
    element.crossOrigin = "anonymous";
    element.preload = "auto";
    audio.current = element;
    element.oncanplaythrough = () => setReady(true);
    element.onerror = () => { setVoiceUnavailable(true); setReady(true); };
    if (INTRO_AUDIO_URL) { element.src = INTRO_AUDIO_URL; element.load(); }
    else { setVoiceUnavailable(true); setReady(true); }
    return () => {
      fallbackRun.current++;
      element.pause();
      element.oncanplaythrough = element.onerror = null;
      void graph.current?.ctx.close().catch(() => {});
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
      levelRef.current = null;
    };
  }, [levelRef]);

  const speakFallback = (position: number, run = ++fallbackRun.current) => {
    if (!("speechSynthesis" in window)) {
      setNotice("La voz no está disponible. Puedes continuar con el botón de la escena.");
      if (position === INTRO_SCENES.length - 1) setFinished(true);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(INTRO_SCENES[position]!.narration);
    utterance.voice = window.speechSynthesis.getVoices().find((voice) => voice.lang.startsWith("es")) ?? null;
    utterance.lang = "es-CO";
    utterance.rate = 1;
    utterance.pitch = 1.03;
    utterance.volume = mutedRef.current ? 0 : 1;
    fallbackVoice.current = utterance;
    utterance.onstart = () => { setNotice(""); onMode("speaking"); };
    utterance.onboundary = (event) => {
      if (run === fallbackRun.current) setProgress(Math.min(1, event.charIndex / Math.max(1, utterance.text.length)));
    };
    utterance.onend = () => {
      if (run !== fallbackRun.current) return;
      if (position === INTRO_SCENES.length - 1) { setFinished(true); setProgress(1); onMode("idle"); }
      else { setIndex(position + 1); setProgress(0); speakFallback(position + 1, run); }
    };
    utterance.onerror = () => {
      if (run !== fallbackRun.current) return;
      setNotice("No pude reproducir la voz. Puedes continuar con el botón de la escena.");
      if (position === INTRO_SCENES.length - 1) setFinished(true);
    };
    window.speechSynthesis.speak(utterance);
  };

  const begin = () => {
    remember();
    pausedRef.current = false;
    setPaused(false);
    setFinished(false);
    setIndex(0);
    setProgress(0);
    setStarted(true);
    const element = audio.current!;
    element.currentTime = 0;
    if (voiceUnavailable) { speakFallback(0); return; }
    try {
      if (!graph.current) {
        const ctx = new AudioContext();
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 512;
        ctx.createMediaElementSource(element).connect(analyser);
        analyser.connect(ctx.destination);
        graph.current = { ctx, analyser };
      }
      void graph.current.ctx.resume();
    } catch { /* Playback stays available without orb analysis. */ }
    void element.play().catch(() => setNotice("Pulsa Continuar para activar la voz."));
  };

  useEffect(() => {
    mutedRef.current = muted;
    if (audio.current) audio.current.muted = muted;
    if (fallbackVoice.current) fallbackVoice.current.volume = muted ? 0 : 1;
  }, [muted]);

  useEffect(() => {
    if (!started || voiceUnavailable) return;
    const element = audio.current!;
    let raf = 0;
    const buffer = new Uint8Array(512);
    const tick = () => {
      const position = sceneAtTime(element.currentTime);
      setIndex(position);
      const start = INTRO_CUES[position]!;
      const end = INTRO_CUES[position + 1] ?? element.duration;
      setProgress(end > start ? Math.min(1, (element.currentTime - start) / (end - start)) : 0);
      const analyser = graph.current?.analyser;
      if (analyser && !element.paused) {
        analyser.getByteTimeDomainData(buffer);
        let sum = 0;
        for (const sample of buffer) sum += ((sample - 128) / 128) ** 2;
        levelRef.current = Math.min(1, Math.sqrt(sum / buffer.length) * 4.5);
      } else levelRef.current = null;
      raf = requestAnimationFrame(tick);
    };
    element.onplaying = () => { setNotice(""); onMode("speaking"); };
    element.onended = () => { setFinished(true); setProgress(1); onMode("idle"); levelRef.current = null; };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); element.onplaying = element.onended = null; };
  }, [started, voiceUnavailable, levelRef, onMode]);

  const togglePause = () => {
    const value = !pausedRef.current;
    pausedRef.current = value;
    setPaused(value);
    if (value) {
      audio.current?.pause();
      if ("speechSynthesis" in window) window.speechSynthesis.pause();
      onMode("idle");
    } else {
      if (!voiceUnavailable) void audio.current?.play().catch(() => setNotice("No pude activar la voz. Intenta continuar otra vez."));
      if ("speechSynthesis" in window) window.speechSynthesis.resume();
    }
  };
  const navigate = (next: number) => {
    if (next < 0 || next >= INTRO_SCENES.length) return;
    setNotice("");
    pausedRef.current = false;
    setPaused(false);
    setFinished(false);
    setProgress(0);
    setIndex(next);
    if (voiceUnavailable) speakFallback(next);
    else if (audio.current) {
      audio.current.currentTime = INTRO_CUES[next]!;
      void audio.current.play().catch(() => setNotice("Pulsa Continuar para activar la voz."));
    }
  };
  const swipeEnd = (event: TouchEvent<HTMLElement>) => {
    if (touchStart.current === null || (event.target as HTMLElement).closest("button")) return;
    const distance = event.changedTouches[0]!.clientX - touchStart.current;
    touchStart.current = null;
    if (Math.abs(distance) >= 55) navigate(index + (distance < 0 ? 1 : -1));
  };

  return (
    <section
      className={`winter-intro ${started ? "is-started" : ""}`}
      aria-label="Presentación de Winter"
      onTouchStart={(event) => {
        touchStart.current = event.touches[0]!.clientX;
      }}
      onTouchEnd={swipeEnd}
    >
      <header className="winter-intro-header">
        <span className="winter-intro-signature">
          WINTER<span>COMPAÑERA DE LUZ</span>
        </span>
        <div className="winter-intro-header-actions">
          {started && <>
            <button type="button" onClick={togglePause} aria-label={paused ? "Continuar presentación" : "Pausar presentación"}>
              {paused ? <Play size={16} /> : <Pause size={16} />}
            </button>
            <button type="button" onClick={() => setMuted((value) => !value)} aria-label={muted ? "Activar sonido" : "Silenciar"}>
              {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
            </button>
          </>}
          <button type="button" onClick={enter}>Saltar presentación</button>
        </div>
      </header>
      {started && <div className="winter-intro-track" aria-label={`Escena ${index + 1} de ${INTRO_SCENES.length}`}>
        {INTRO_SCENES.map((_, position) => <span key={position}>
          <i style={{ transform: `scaleX(${position < index ? 1 : position === index ? Math.max(.12, progress) : 0})` }} />
        </span>)}
      </div>}
      {!started ? (
        <div className="winter-intro-welcome">
          <span className="winter-intro-eyebrow">QUIÉN SOY · QUÉ PODEMOS HACER</span>
          <h2>
            Conoce a <em>Winter.</em>
          </h2>
          <p>Una voz cálida. Una conversación fluida. Respuestas con lógica.</p>
          <button className="winter-intro-primary" type="button" onClick={begin} disabled={!ready}>
            <Play size={16} /> Comenzar
          </button>
          <span className="winter-intro-footnote">
            {ready ? "Narración continua · puedes pausarla cuando quieras" : "Preparando la voz…"}
          </span>
        </div>
      ) : (
        <>
          <div key={index} className="winter-intro-scene" aria-live="polite">
            <div className="winter-intro-scene-meta">
              <span className="winter-intro-eyebrow">{scene.label}</span>
              <span className="winter-intro-count">
                {String(index + 1).padStart(2, "0")} /{" "}
                {String(INTRO_SCENES.length).padStart(2, "0")}
              </span>
            </div>
            <h2>{scene.title}</h2>
            <p className="winter-intro-subtitle">{scene.subtitle}</p>
            {scene.example && (
              <p className="winter-intro-example">
                <span>PRUEBA CON</span>«{scene.example}»
              </p>
            )}
            {scene.details && (
              <div className="winter-intro-details">
                {scene.details.map((detail) => {
                  const Icon = DETAIL_ICONS[detail.icon];
                  return (
                    <div key={detail.title}>
                      <Icon aria-hidden="true" />
                      <strong>{detail.title}</strong>
                      <span>{detail.description}</span>
                    </div>
                  );
                })}
              </div>
            )}
            <p className="sr-only">{scene.narration}</p>
            {notice && <p className="winter-intro-notice" role="status">{notice}</p>}
            {notice && index < INTRO_SCENES.length - 1 && (
              <button className="winter-intro-primary" type="button" onClick={() => navigate(index + 1)}>
                Continuar <ArrowRight size={17} />
              </button>
            )}
            {index === INTRO_SCENES.length - 1 && finished && (
              <button
                className="winter-intro-primary winter-intro-enter"
                type="button"
                onClick={enter}
              >
                Empezamos <ArrowRight size={17} />
              </button>
            )}
          </div>
        </>
      )}
    </section>
  );
}
