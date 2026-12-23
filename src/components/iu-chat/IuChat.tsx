import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import {
  ArrowDown, ArrowLeft, ArrowUp, Camera, ChevronUp, Command, Copy, Image as ImageIcon, MessageCircle, Mic, MonitorUp, Paperclip, Pencil, Play, Plus, QrCode, RotateCcw, Search, Square, ThumbsUp, Trash2, Volume2, VolumeX, X,
} from "lucide-react";
import QRCode from "qrcode";
import type { OrbMode } from "@/components/iu-orb/orb-scene";
import { isMobile, startListening } from "./listen";
import { attachmentsFit, captureScreen, DEFAULT_CAMERA_FACING, frameFromVideoEl, imageFileToDataUrl, nextCameraFacing, videoFileToFrames, type CameraFacing } from "./media";
import { editedHistory, messageDate, messageTime, nextSpeechPhrase, regenerationHistory, requestMessages, speechChunks, toggleLike, type Msg } from "./messages";
import { creatorReply, deviceTimeReply, deviceTimeZone } from "./companion";
import { parseWinterCommand, winterNamed, type WinterCommand } from "./commands";
import { visualCommandAction } from "./visual-commands";
import { asksForCommands, COMMAND_HELP, COMMAND_HELP_TEXT } from "./command-help";
import { Button } from "@/components/ui/button";

type Attachment = { id: number; kind: "image" | "video" | "text"; name: string; data: string; frames?: string[]; description?: string };
type Props = {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onMode: (m: OrbMode) => void;
  height: number;
  onHeight: (h: number) => void;
  maxHeight: number;
  minHeight: number;
  inCall: boolean;
  levelRef: { current: number | null };
  onCallEnd: () => void;
};

const SILENT =
  "data:audio/mp3;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjU4Ljc2LjEwMAAAAAAAAAAAAAAA//tQAAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAACAAABIADAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDA////////////////////////////////////////////AAAAAExhdmM1OC4xMwAAAAAAAAAAAAAAACQDgAAAAAAAAAEg+dsvGAAAAAAAAAAAAAAAAAAAAAAA//sQZAAP8AAAaQAAAAgAAA0gAAABAAABpAAAACAAADSAAAAETEFNRTMuMTAwVVVVVVVVVVVVVVVV";


export function IuChat({ open, onOpenChange, onMode, height, onHeight, maxHeight, minHeight, inCall, onCallEnd, levelRef }: Props) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [voice, setVoice] = useState(true);
  const [commandsOpen, setCommandsOpen] = useState(false);
  const [readingCommands, setReadingCommands] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [matchIndex, setMatchIndex] = useState(0);
  const [clearArmed, setClearArmed] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const clearTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const remembered = useRef<Msg[]>([]);
  const searchRef = useRef<HTMLInputElement>(null);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [camera, setCamera] = useState<MediaStream | null>(null);
  const [facing, setFacing] = useState<CameraFacing>(DEFAULT_CAMERA_FACING);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraBusy, setCameraBusy] = useState(false);
  const [live, setLive] = useState(false);
  const [visualOpen, setVisualOpen] = useState(false);
  const [source, setSource] = useState<"camera" | "screen">("camera");
  const [screenPermission, setScreenPermission] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const cameraRequest = useRef(0);
  const cameraStream = useRef<MediaStream | null>(null);
  const lastVisualLive = useRef(false);
  const replyAbort = useRef<AbortController | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [heard, setHeard] = useState("");
  const [editing, setEditing] = useState<number | null>(null);
  const [editText, setEditText] = useState("");
  const [reading, setReading] = useState<number | null>(null);
  const [expandedMessage, setExpandedMessage] = useState<number | null>(null);
  const heardTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const voiceRef = useRef(true);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const queue = useRef<{ text: string; audio?: Promise<string | null> }[]>([]);
  const playbackDone = useRef<(() => void) | null>(null);
  const playing = useRef(false);
  const streaming = useRef(false);
  const gen = useRef(0);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const camRef = useRef<HTMLVideoElement>(null);
  const recRef = useRef<{ stop: () => void; finish?: () => void } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLInputElement>(null);
  const idRef = useRef(0);

  useEffect(() => { voiceRef.current = voice; if (!voice) stopAudio(); }, [voice]);
  useEffect(() => { listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" }); }, [messages]);
  useEffect(() => { if (open) inputRef.current?.focus(); }, [open]);
  useEffect(() => () => { cameraRequest.current++; cameraStream.current?.getTracks().forEach((track) => track.stop()); replyAbort.current?.abort(); }, []);
  useEffect(() => {
    if (camRef.current && camera) {
      camRef.current.srcObject = camera;
      void camRef.current.play().catch(() => setNotice("No pude mostrar la cámara. Intenta abrirla de nuevo."));
    }
    return () => camera?.getTracks().forEach((t) => t.stop());
  }, [camera]);
  useEffect(() => {
    const track = camera?.getVideoTracks()[0];
    if (!track) return;
    const ended = () => { closeCamera(); setNotice("La imagen en vivo se detuvo."); };
    track.addEventListener("ended", ended);
    return () => track.removeEventListener("ended", ended);
  }, [camera]);
  useEffect(() => { if (!notice) return; const t = setTimeout(() => setNotice(null), 3200); return () => clearTimeout(t); }, [notice]);

  const startDrag = (e: ReactPointerEvent) => {
    e.preventDefault();
    const y0 = e.clientY;
    const h0 = height;
    const move = (ev: PointerEvent) => onHeight(Math.min(maxHeight, Math.max(minHeight, h0 + (y0 - ev.clientY))));
    const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  // ---- Voice: professional female voice from the server, played in order sentence by sentence.
  // Winter's own voice level drives the orb while she speaks, so the waves follow her words.
  const voiceLevel = useRef<number | null>(null);
  const voiceAnimation = useRef(0);
  const disposed = useRef(false);
  const voiceGraph = useRef<{ ctx: AudioContext; an?: AnalyserNode } | null>(null);
  const audio = () => {
    const a = (audioRef.current ??= new Audio());
    try {
      const g = (voiceGraph.current ??= { ctx: new AudioContext() });
      if (!g.an) void g.ctx.resume().then(() => {
        if (disposed.current || g.an || g.ctx.state !== "running") return;
        const an = g.ctx.createAnalyser(); an.fftSize = 512; an.smoothingTimeConstant = 0.6;
        g.ctx.createMediaElementSource(a).connect(an); an.connect(g.ctx.destination);
        g.an = an;
        const buf = new Uint8Array(an.fftSize);
        const tick = () => {
          if (!a.paused && !a.ended) {
            an.getByteTimeDomainData(buf);
            let sum = 0; for (const v of buf) { const x = (v - 128) / 128; sum += x * x; }
            voiceLevel.current = Math.min(1, Math.sqrt(sum / buf.length) * 4.5);
            if (!listeningRef.current) levelRef.current = voiceLevel.current;
          } else if (voiceLevel.current !== null) {
            voiceLevel.current = null;
            if (!listeningRef.current) levelRef.current = null;
          }
          voiceAnimation.current = requestAnimationFrame(tick);
        };
        tick();
      }).catch(() => {});
    } catch { /* orb keeps its built-in rhythm */ }
    return a;
  };
  const settle = () => {
    if (playing.current || streaming.current || queue.current.length > 0) return;
    if (callRef.current) listenForCall();
    else onMode("idle");
  };
  function stopAudio() {
    gen.current += 1;
    for (const queued of queue.current) void queued.audio?.then((url) => { if (url) URL.revokeObjectURL(url); });
    queue.current = [];
    playing.current = false;
    audioRef.current?.pause();
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    playbackDone.current?.(); playbackDone.current = null;
    setReading(null);
    setReadingCommands(false);
  }
  const fallbackSpeak = (text: string) =>
    new Promise<void>((res) => {
      if (!("speechSynthesis" in window)) return res();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "es-CO";
      u.voice = window.speechSynthesis.getVoices().find((v) => v.lang === "es-CO") ?? window.speechSynthesis.getVoices().find((v) => v.lang.startsWith("es")) ?? null;
      u.rate = 1.02;
      u.pitch = 0.98;
      playbackDone.current = res;
      u.onend = u.onerror = () => res();
      window.speechSynthesis.speak(u);
    });
  const pump = async (g: number) => {
    if (playing.current) return;
    playing.current = true;
    while (queue.current.length && g === gen.current) {
      const next = queue.current[0];
      prepareVoice(g);
      const url = next ? await next.audio : null;
      if (g !== gen.current) { if (url) URL.revokeObjectURL(url); break; }
      queue.current.shift();
      prepareVoice(g);
      onMode("speaking");
      if (url) {
        const a = audio();
        a.src = url;
        let blocked = false;
        await new Promise<void>((res) => { playbackDone.current = res; a.onended = () => res(); a.onerror = () => { blocked = true; res(); }; a.play().catch(() => { blocked = true; res(); }); });
        URL.revokeObjectURL(url);
        if (blocked && next && g === gen.current) {
          setNotice("El navegador bloqueó el audio. Permite el sonido o pulsa Escuchar en voz alta.");
          await fallbackSpeak(next.text);
        }
      } else if (next) await fallbackSpeak(next.text);
    }
    if (g === gen.current) { playbackDone.current = null; playing.current = false; setReading(null); setReadingCommands(false); settle(); }
  };
  const speak = (text: string, force = false) => {
    if (!voiceRef.current && !force) return;
    const g = gen.current;
    for (const t of speechChunks(text)) queue.current.push({ text: t });
    prepareVoice(g);
    void pump(g);
  };
  // Only two prepared phrases at a time: prefetch the next without flooding speech generation.
  function prepareVoice(g: number) {
    if (g !== gen.current) return;
    for (const item of queue.current.slice(0, 2)) {
      item.audio ??= fetch("/api/speech", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: item.text }) })
        .then(async (r) => {
          if (!r.ok) return null;
          const blob = await r.blob();
          return g === gen.current ? URL.createObjectURL(blob) : null;
        }).catch(() => null);
    }
  }
  function readCommands() {
    replyAbort.current?.abort(); replyAbort.current = null; streaming.current = false; setBusy(false);
    stopAudio(); recRef.current?.stop(); updateListening(false);
    setReadingCommands(voiceRef.current); speak(COMMAND_HELP_TEXT); settle();
  }
  const readMessage = (m: Msg) => {
    if (reading === m.id) { stopAudio(); settle(); return; }
    stopAudio();
    recRef.current?.stop(); setListening(false);
    setReading(m.id); speak(m.content, true);
  };
  const copyMessage = async (m: Msg) => {
    try { await navigator.clipboard.writeText(m.content); setNotice("Mensaje copiado."); }
    catch { setNotice("No pude copiar. Puedes seleccionar el texto y copiarlo."); }
  };

  // ---- Attachments
  const add = (a: Omit<Attachment, "id">) => setAttachments((l) => {
    if (!attachmentsFit([...l, a])) {
      setNotice("Puedes enviar hasta 4 adjuntos y 12 imágenes o momentos de video por mensaje.");
      return l;
    }
    return [...l, { ...a, id: ++idRef.current }];
  });
  const onFiles = async (files: FileList | null) => {
    setPreparing(true);
    try {
    for (const f of Array.from(files ?? [])) {
      try {
        if (f.type.startsWith("image/")) add({ kind: "image", name: f.name, data: await imageFileToDataUrl(f) });
        else if (f.type.startsWith("video/")) {
          const { frames, times, duration } = await videoFileToFrames(f);
          add({ kind: "video", name: f.name, data: frames[0]!, frames,
            description: `[Video ${f.name}: duración ${duration.toFixed(1)} s. ${frames.length} fotogramas ordenados en ${times.map((t) => t.toFixed(1) + " s").join(", ")}. Solo imágenes, sin audio.]` });
        }
        else if (f.size < 400_000) add({ kind: "text", name: f.name, data: (await f.text()).slice(0, 20000) });
        else setNotice(`No puedo leer "${f.name}" todavía.`);
      } catch (error) {
        setNotice(error instanceof Error ? error.message : `No pude abrir "${f.name}".`);
      }
    }
    } finally { setPreparing(false); }
  };
  const shareScreen = async () => {
    if (!navigator.mediaDevices?.getDisplayMedia) { setNotice("Este navegador no permite compartir pantalla. Puedes adjuntar una captura o usar la cámara."); return; }
    try { add({ kind: "image", name: "Pantalla", data: await captureScreen() }); }
    catch { setNotice("No se compartió la pantalla. Confirma el permiso para intentarlo de nuevo."); }
  };
  const openCamera = async (direction: CameraFacing = DEFAULT_CAMERA_FACING, asLive = false) => {
    const request = ++cameraRequest.current;
    setVisualOpen(true); setScreenPermission(false);
    setCameraBusy(true); setCameraReady(false); setLive(asLive);
    cameraStream.current?.getTracks().forEach((t) => t.stop()); cameraStream.current = null; setCamera(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraBusy(false);
      setNotice("Este navegador no permite abrir la cámara. Puedes adjuntar una foto desde Galería.");
      return false;
    }
    try {
      const video = { width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 24, max: 30 } };
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { ...video, facingMode: { exact: direction } }, audio: false });
      } catch (error) {
        if (error instanceof DOMException && error.name !== "OverconstrainedError" && error.name !== "NotFoundError") throw error;
        stream = await navigator.mediaDevices.getUserMedia({ video: { ...video, facingMode: { ideal: direction } }, audio: false });
      }
      if (request !== cameraRequest.current) { stream.getTracks().forEach((t) => t.stop()); return false; }
      const actual = stream.getVideoTracks()[0]?.getSettings().facingMode;
      if (actual && actual !== direction) setNotice("Este dispositivo no tiene disponible la cámara solicitada; se muestra la que sí está disponible.");
      setSource("camera");
      cameraStream.current = stream; lastVisualLive.current = asLive;
      setFacing(actual === "user" || actual === "environment" ? actual : direction); setCamera(stream);
      return true;
    } catch { setNotice(`No pude abrir la cámara ${direction === "environment" ? "trasera" : "frontal"}. Permite el acceso y comprueba que esté disponible.`); return false; }
    finally { if (request === cameraRequest.current) setCameraBusy(false); }
  };
  const closeCamera = () => { cameraRequest.current++; cameraStream.current?.getTracks().forEach((t) => t.stop()); cameraStream.current = null; setCamera(null); setCameraReady(false); setCameraBusy(false); setLive(false); setScreenPermission(false); setVisualOpen(false); };
  const openScreenLive = async () => {
    if (!navigator.mediaDevices?.getDisplayMedia) { setNotice("Este navegador no permite compartir pantalla. Puedes adjuntar una captura o usar la cámara."); setScreenPermission(false); return false; }
    const request = ++cameraRequest.current;
    setCameraBusy(true); setCameraReady(false); setVisualOpen(true); setScreenPermission(false); setLive(true);
    cameraStream.current?.getTracks().forEach((t) => t.stop()); cameraStream.current = null; setCamera(null);
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
      if (request !== cameraRequest.current) { stream.getTracks().forEach((t) => t.stop()); return false; }
      cameraStream.current = stream; lastVisualLive.current = true;
      setSource("screen"); setLive(true); setCamera(stream); return true;
    } catch { setLive(false); setNotice("No se compartió la pantalla. Puedes volver a elegirla y confirmar el permiso."); return false; }
    finally { if (request === cameraRequest.current) setCameraBusy(false); }
  };
  const snap = () => {
    if (!camRef.current || !cameraReady) return;
    try {
      add({ kind: "image", name: "Foto", data: frameFromVideoEl(camRef.current) });
      if (!live) { closeCamera(); onOpenChange(true); }
    }
    catch { setNotice("Espera a que la cámara muestre una imagen e inténtalo de nuevo."); }
  };
  const showQr = async () => setQr(await QRCode.toDataURL(window.location.href, { margin: 1, width: 320, color: { dark: "#ffffffff", light: "#00000000" } }));
  const toggleMic = () => {
    if (listening) { recRef.current?.finish?.(); return; }
    const base = input ? input + " " : "";
    recRef.current = startListening({
      onInterim: (t) => { setInput(base + t); setHeard(t); },
      onFinal: (t) => { setListening(false); if (parseWinterCommand(t)) { setInput(""); void sendRef.current(t); } else { setInput(base + t); if (!streaming.current && !playing.current) onMode("idle"); } },
      onError: (k) => { setListening(false); onMode("idle"); setNotice(k === "denied" ? "Permite el micrófono para dictar." : "Tu navegador no permite dictar por voz."); },
    });
    setListening(true);
    onMode("listening");
  };

  const send = async (spokenText?: string) => {
    const text = (spokenText ?? input).trim();
    if (voiceRef.current && spokenText === undefined) { const a = audio(); a.src = SILENT; void a.play().catch(() => {}); }
    const command = parseWinterCommand(text);
    if (asksForCommands(text)) {
      replyAbort.current?.abort(); replyAbort.current = null; streaming.current = false; setBusy(false);
      recRef.current?.stop(); updateListening(false); stopAudio();
      setCommandsOpen(true); onOpenChange(true); onHeight(maxHeight);
      if (spokenText === undefined) setInput("");
      const now = Date.now();
      setMessages((history) => [...history,
        { id: ++idRef.current, role: "user", content: text, createdAt: now, receivedAt: now },
        { id: ++idRef.current, role: "assistant", content: COMMAND_HELP_TEXT, createdAt: now, receivedAt: now },
      ]);
      setReadingCommands(voiceRef.current); speak(COMMAND_HELP_TEXT); settle(); return;
    }
    if (!command && ((!text && attachments.length === 0) || busy || preparing)) return;
    stopAudio();
    if (command) {
      replyAbort.current?.abort(); replyAbort.current = null; streaming.current = false;
      if (spokenText === undefined) setInput("");
      recRef.current?.stop(); setListening(false);
      setBusy(true);
      const result = await executeCommand(command);
      const now = Date.now();
      setMessages((history) => [...history,
        { id: ++idRef.current, role: "user", content: text, createdAt: now, receivedAt: now },
        { id: ++idRef.current, role: "assistant", content: result, createdAt: now, receivedAt: now },
      ]);
      setBusy(false);
      if (command !== "voice-off") {
        recRef.current?.stop(); updateListening(false);
        speak(result); settle();
      } else { updateListening(false); settle(); }
      return;
    }
    if (callRef.current && spokenText === undefined) { recRef.current?.stop(); setListening(false); }
    if (voiceRef.current) { const a = audio(); a.src = SILENT; void a.play().catch(() => {}); }
    const files = attachments.filter((a) => a.kind === "text").map((a) => `\n\n[Archivo ${a.name}]\n${a.data}`).join("");
    const images = attachments.flatMap((a) => a.frames ?? (a.kind === "image" ? [a.data] : []));
    let visualContext = attachments.filter((a) => a.kind !== "text").map((a) => a.description ?? `[Imagen: ${a.name}]`).join("\n");
    if (live) {
      if (!cameraReady || !camRef.current || !camera?.active) { setNotice("Espera a que Live muestre una imagen antes de preguntar."); settle(); return; }
      if (images.length >= 12) { setNotice("Quita un momento adjunto para incluir la imagen actual de Live."); settle(); return; }
      try {
        images.push(frameFromVideoEl(camRef.current));
        visualContext += `\n[Live: la última imagen es una captura actual de ${source === "screen" ? "la pantalla compartida" : facing === "user" ? "la cámara frontal" : "la cámara trasera"}, tomada al hacer esta pregunta. Describe solo detalles visibles; no es un video continuo ni incluye audio. Si se solicita detalle, explica objetos, colores, posición y texto legible; reconoce incertidumbre. No afirmes buscar en internet ni controlar herramientas por tu cuenta.]`;
      } catch { setNotice("No pude capturar la imagen de Live. Intenta de nuevo."); settle(); return; }
    }
    const user: Msg = { id: ++idRef.current, role: "user", content: text + files, createdAt: Date.now(), ...(images.length ? { images, visualContext } : {}) };
    const history = [...messages, user];
    if (spokenText === undefined) setInput(""); setAttachments([]);
    await reply(history);
  };

  const executeCommand = async (command: WinterCommand): Promise<string> => {
    const action = visualCommandAction(command, { source, live: camera || cameraBusy ? live : lastVisualLive.current, facing });
    if (action?.kind === "stop") { closeCamera(); return "Imagen apagada. Ya no comparto cámara ni pantalla."; }
    if (action?.kind === "camera") {
      return await openCamera(action.facing, action.live)
        ? `Cámara ${action.facing === "environment" ? "trasera" : "frontal"} encendida${action.live ? " en Live" : ""}.`
        : "Permite el acceso a la cámara y vuelve a intentarlo.";
    }
    if (action?.kind === "screen") {
      if (!navigator.mediaDevices?.getDisplayMedia) return "Este navegador no ofrece compartir pantalla; puedes usar la cámara o adjuntar una captura.";
      if (navigator.userActivation?.isActive) return await openScreenLive() ? "Pantalla compartida." : "No se compartió la pantalla. Confirma la selección para volver a intentarlo.";
      setVisualOpen(true); setScreenPermission(true);
      return "Confirma Compartir pantalla para elegir qué mostrarme.";
    }
    switch (command) {
      case "capture": if (!cameraReady || !camera) return "Primero enciende la cámara y espera a que aparezca la imagen."; snap(); return "Captura añadida. Puedes enviarla con tu pregunta.";
      case "voice-on": voiceRef.current = true; setVoice(true); return "Mi voz está activada.";
      case "voice-off": voiceRef.current = false; setVoice(false); stopAudio(); return "Mi voz está silenciada.";
      case "chat-on": onOpenChange(true); return "Aquí está nuestro chat.";
      case "chat-off": onOpenChange(false); return "Cerré el chat.";
      case "qr-on": await showQr(); return "Aquí tienes el código QR.";
      case "qr-off": setQr(null); return "Cerré el código QR.";
      case "gallery": case "files": case "video":
        onOpenChange(true);
        return `Pulsa ${command === "gallery" ? "Galería" : command === "files" ? "Adjuntar archivo" : "Vídeo"} para elegir qué quieres enviarme. El dispositivo requiere que lo selecciones tú.`;
      case "mic-on": if (!callRef.current) toggleMic(); return "Puedes dictarme tu mensaje.";
      case "mic-off": recRef.current?.stop(); setListening(false); if (callRef.current) onCallEnd(); return "Dejé de escuchar el micrófono.";
      case "call-off": closeCamera(); onCallEnd(); return "Aquí estaré cuando quieras volver.";
      default: return "Orden completada.";
    }
  };

  const reply = async (history: Msg[]) => {
    const controller = new AbortController();
    replyAbort.current?.abort(); replyAbort.current = controller;
    stopAudio();
    const assistant: Msg = { id: ++idRef.current, role: "assistant", content: "", createdAt: Date.now() };
    setMessages([...history, assistant]); setBusy(true);
    streaming.current = true;
    onMode("thinking");
    const latest = history.at(-1)?.content ?? "";
    const localAnswer = history.at(-1)?.images?.length ? null : creatorReply(latest, assistant.id) ?? deviceTimeReply(latest);
    if (localAnswer) {
      const receivedAt = Date.now();
      setMessages((current) => current.map((item) => item.id === assistant.id ? { ...item, content: localAnswer, receivedAt } : item));
      setBusy(false);
      streaming.current = false;
      speak(localAnswer);
      settle();
      return;
    }
    let full = ""; let spoken = 0;
    try {
      const res = await fetch("/api/chat", {
        signal: controller.signal,
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // Bounded available conversation context preserves details without unbounded requests.
        body: JSON.stringify({
          timeZone: deviceTimeZone(),
          messages: requestMessages([...remembered.current, ...history]),
        }),
      });
      if (!res.ok || !res.body) throw new Error("no body");
      const receivedAt = Date.now();
      setMessages((m) => m.map((item) => item.id === history.at(-1)?.id ? { ...item, receivedAt: item.receivedAt ?? receivedAt } : item));
      const show = (content: string) => setMessages((m) => m.map((item) => item.id === assistant.id ? { ...item, content, receivedAt: item.receivedAt ?? Date.now() } : item));
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      for (;;) {
        const { done, value } = await reader.read();
        if (controller.signal.aborted) return;
        if (done) break;
        full += dec.decode(value, { stream: true });
        const shown = full.replace("\u0000", "");
        show(shown);
        let phrase: string | null;
        while ((phrase = nextSpeechPhrase(shown.slice(spoken))) !== null) {
          speak(phrase); spoken += phrase.length;
        }
      }
      full += dec.decode();
      const shown = full.replace("\u0000", "");
      speak(shown.slice(spoken));
      if (!shown.trim()) show("…");
    } catch {
      if (controller.signal.aborted) return;
      const message = "No pude conectar. Inténtalo de nuevo.";
      setMessages((m) => m.map((item) => item.id === assistant.id ? { ...item, content: message, receivedAt: Date.now() } : item));
      speak(message);
    } finally {
      if (replyAbort.current === controller) { replyAbort.current = null; streaming.current = false; setBusy(false); settle(); }
    }
  };

  const saveEdit = () => {
    if (busy || editing === null) return;
    const history = editedHistory(messages, editing, editText, Date.now());
    if (!history) return;
    setEditing(null); recRef.current?.stop(); setListening(false);
    void reply(history);
  };
  const regenerate = (id: number) => {
    if (busy) return;
    const history = regenerationHistory(messages, id);
    if (!history) return;
    setEditing(null); recRef.current?.stop(); setListening(false);
    void reply(history);
  };

  // ---- Call: hands-free loop (listen → answer aloud → listen again) while inCall is true.
  const callRef = useRef(false);
  const sendRef = useRef(send);
  sendRef.current = send;
  function listenForCall() {
    if (!callRef.current || listeningRef.current || playing.current || streaming.current) return;
    updateListening(true); onMode("listening");
    if (heardTimer.current) clearTimeout(heardTimer.current);
    recRef.current = startListening({
      onInterim: (t) => { if (heardTimer.current) clearTimeout(heardTimer.current); setHeard(t); },
      onFinal: (heard) => {
        updateListening(false);
        setHeard(heard);
        if (heardTimer.current) clearTimeout(heardTimer.current);
        heardTimer.current = setTimeout(() => setHeard(""), 3500);
        if (!callRef.current) return;
        const named = winterNamed(heard);
        if (named || parseWinterCommand(heard) || asksForCommands(heard)) void sendRef.current(heard);
        else listenForCall();
      },
      onError: (k) => { setNotice(k === "denied" ? "Permite el micrófono para la llamada." : "Tu navegador no permite llamadas por voz."); onCallEnd(); },
    });
  }
  const micRef = useRef<{ stop: () => void } | null>(null);
  const listeningRef = useRef(false);
  function updateListening(value: boolean) { listeningRef.current = value; setListening(value); }
  useEffect(() => { listeningRef.current = listening; }, [listening]);
  const startMicLevel = async () => {
    try {
      if (isMobile()) return;
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      if (!callRef.current || disposed.current) { stream.getTracks().forEach((track) => track.stop()); return; }
      const ctx = new AudioContext();
      const an = ctx.createAnalyser(); an.fftSize = 512;
      ctx.createMediaStreamSource(stream).connect(an);
      const buf = new Uint8Array(an.fftSize);
      let raf = 0;
      const tick = () => {
        an.getByteTimeDomainData(buf);
        let sum = 0; for (const v of buf) { const x = (v - 128) / 128; sum += x * x; }
        levelRef.current = listeningRef.current ? Math.min(1, Math.sqrt(sum / buf.length) * 6) : voiceLevel.current;
        raf = requestAnimationFrame(tick);
      };
      tick();
      micRef.current = { stop: () => { cancelAnimationFrame(raf); stream.getTracks().forEach((t) => t.stop()); void ctx.close(); levelRef.current = null; } };
    } catch { /* level stays on built-in rhythm */ }
  };
  useEffect(() => {
    callRef.current = inCall;
    if (inCall) {
      onOpenChange(false);
      void startMicLevel();
      if (voiceRef.current) { const a = audio(); a.src = SILENT; void a.play().catch(() => {}); }
      stopAudio();
      listenForCall();
    } else {
      micRef.current?.stop(); micRef.current = null;
      recRef.current?.stop();
      setHeard("");
      stopAudio();
      onMode("idle");
      if (callRef.current === false) closeCamera();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inCall]);

  useEffect(() => {
    disposed.current = false;
    return () => {
    disposed.current = true;
    cancelAnimationFrame(voiceAnimation.current);
    micRef.current?.stop();
    recRef.current?.stop();
    if (heardTimer.current) clearTimeout(heardTimer.current);
    stopAudio();
    void voiceGraph.current?.ctx.close().catch(() => {});
    };
  }, []);

  const needle = query.trim().toLocaleLowerCase();
  const matches = needle ? messages.filter((m) => m.content.split("\n\n[Archivo")[0]!.toLocaleLowerCase().includes(needle)) : [];
  const selectedMatch = matches.length ? matchIndex % matches.length : 0;
  const matchId = matches[selectedMatch]?.id;
  useEffect(() => {
    if (!searchOpen) return;
    searchRef.current?.focus();
  }, [searchOpen]);
  useEffect(() => {
    if (!searchOpen || matchId === undefined || !listRef.current) return;
    const list = listRef.current;
    const item = document.getElementById(`winter-message-${matchId}`);
    if (item) list.scrollTo({ top: list.scrollTop + item.getBoundingClientRect().top - list.getBoundingClientRect().top - 12, behavior: "smooth" });
  }, [searchOpen, matchId]);
  useEffect(() => () => { if (clearTimer.current) clearTimeout(clearTimer.current); }, []);

  const armClear = () => {
    if (clearTimer.current) clearTimeout(clearTimer.current);
    if (clearArmed) { setClearArmed(false); setConfirmClear(true); return; }
    setClearArmed(true);
    clearTimer.current = setTimeout(() => setClearArmed(false), 3000);
  };
  const clearChat = () => {
    replyAbort.current?.abort(); replyAbort.current = null; streaming.current = false;
    recRef.current?.stop(); setListening(false); stopAudio();
    remembered.current = [...remembered.current, ...messages.filter((m) => m.content.trim())].slice(-40);
    setMessages([]); setBusy(false); setEditing(null); setExpandedMessage(null);
    setCommandsOpen(false); setSearchOpen(false); setQuery(""); setMatchIndex(0);
    setConfirmClear(false); setClearArmed(false); onMode("idle");
    setNotice("Chat limpio. Winter conserva el contexto disponible de esta sesión.");
  };
  const toggleCommands = () => {
    if (!commandsOpen) {
      onHeight(maxHeight);
      if (voiceRef.current) { const a = audio(); a.src = SILENT; void a.play().catch(() => {}); }
      readCommands();
    } else if (readingCommands) { stopAudio(); settle(); }
    setCommandsOpen((value) => !value);
  };

  // A single history entry lets the device Back button dismiss the current layer.
  const pushedChat = useRef(false);
  const backAction = useRef<() => boolean>(() => false);
  backAction.current = () => {
    if (confirmClear) { setConfirmClear(false); return true; }
    if (qr) { setQr(null); return true; }
    if (visualOpen || cameraBusy || camera) { closeCamera(); return true; }
    if (toolsOpen) { setToolsOpen(false); return true; }
    if (searchOpen) { setSearchOpen(false); setQuery(""); return true; }
    if (commandsOpen) { setCommandsOpen(false); if (readingCommands) { stopAudio(); settle(); } return true; }
    if (open) { onOpenChange(false); return false; }
    return false;
  };
  const layerActive = open || visualOpen || cameraBusy || !!camera || !!qr;
  useEffect(() => {
    if (!layerActive) {
      if (pushedChat.current && window.history.state?.winterChat) window.history.back();
      pushedChat.current = false;
      return;
    }
    const push = () => {
      window.history.pushState({ ...window.history.state, winterChat: true }, "", window.location.href);
      pushedChat.current = true;
    };
    if (isMobile()) {
      if (!window.history.state?.winterChat) push();
      else pushedChat.current = true;
    }
    const pop = () => {
      if (!pushedChat.current) return;
      pushedChat.current = false;
      if (backAction.current()) push();
    };
    const key = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault(); backAction.current();
    };
    window.addEventListener("popstate", pop); window.addEventListener("keydown", key);
    return () => { window.removeEventListener("popstate", pop); window.removeEventListener("keydown", key); };
  }, [layerActive]);

  const tools = [
    { label: "Cámara", icon: Camera, run: () => openCamera(DEFAULT_CAMERA_FACING, false) },
    { label: "Live", icon: Camera, run: () => openCamera(DEFAULT_CAMERA_FACING, true) },
    { label: "Compartir pantalla", icon: MonitorUp, run: shareScreen },
    { label: "Vídeo", icon: Play, run: () => videoRef.current?.click() },
    { label: "Adjuntar archivo", icon: Paperclip, run: () => fileRef.current?.click() },
    { label: "Galería", icon: ImageIcon, run: () => galleryRef.current?.click() },
    { label: "Código QR", icon: QrCode, run: showQr },
    { label: listening ? "Detener dictado" : "Dictar", icon: Mic, run: toggleMic },
    { label: voice ? "Silenciar voz" : "Activar voz", icon: voice ? Volume2 : VolumeX, run: () => setVoice((v) => !v) },
    { label: "Comandos", icon: Command, run: toggleCommands },
  ];

  return (
    <>
      <p aria-live="polite" aria-label="Escucha de Winter"
        data-chat-open={open}
        style={{ "--listening-chat-height": `${height}px` } as CSSProperties}
        className={`iu-listening-text pointer-events-none absolute inset-x-6 z-20 mx-auto max-w-md text-center text-sm leading-relaxed font-light transition-opacity duration-500 ${heard || listening ? "opacity-100" : "opacity-0"}`}>
        <span>{heard || (listening ? "Te escucho…" : "")}</span>
      </p>
      <Button variant="ghost" size="icon"
        type="button"
        aria-label={open ? "Cerrar chat" : "Abrir chat"}
        title="Abrir chat con Winter"
        onClick={() => onOpenChange(!open)}
        className={`iu-chat-orb absolute left-1/2 z-20 -translate-x-1/2 ${open ? "pointer-events-none scale-75 opacity-0" : "scale-100 opacity-100"}`}
      >
        <span className="iu-chat-orb__core"><MessageCircle className="size-5" /></span>
      </Button>

      <input ref={fileRef} aria-label="Adjuntar archivos" type="file" multiple hidden onChange={(e) => { void onFiles(e.target.files); e.target.value = ""; }} />
      <input ref={galleryRef} aria-label="Adjuntar imágenes" type="file" accept="image/*" multiple hidden onChange={(e) => { void onFiles(e.target.files); e.target.value = ""; }} />
      <input ref={videoRef} aria-label="Adjuntar video" type="file" accept="video/*" hidden onChange={(e) => { void onFiles(e.target.files); e.target.value = ""; }} />

      <section
        aria-label="Chat con Winter"
        aria-hidden={!open}
        style={{ height }}
        className={`glass-panel iu-chat-shell absolute inset-x-3 z-30 mx-auto flex max-w-xl flex-col overflow-hidden rounded-[28px] transition-[opacity,translate] duration-700 ease-[cubic-bezier(.2,.8,.2,1)] ${open ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-8 opacity-0"}`}
      >
        <div role="separator" aria-label="Arrastra para agrandar el chat" onPointerDown={startDrag}
          className="flex h-4 shrink-0 cursor-ns-resize touch-none items-center justify-center">
          <span className="h-1 w-10 rounded-full bg-(--tint)/40" />
        </div>
        <div className="mx-4 flex shrink-0 items-center gap-2 border-b border-(--tint)/15 pb-2">
          <button type="button" aria-label="Volver a Winter" onClick={() => { setToolsOpen(false); setSearchOpen(false); setQuery(""); onOpenChange(false); }}
            className="grid size-9 place-items-center rounded-full text-foreground/65 transition hover:bg-(--tint)/15">
            <ArrowLeft className="size-4" />
          </button>
          <span className="min-w-0 flex-1 font-display text-xs tracking-[0.18em] text-foreground/70 uppercase">Chat</span>
          <button type="button" aria-label="Buscar en el chat" aria-expanded={searchOpen}
            onClick={() => { setSearchOpen((v) => !v); setQuery(""); setMatchIndex(0); }}
            className={`grid size-9 place-items-center rounded-full transition hover:bg-(--tint)/15 ${searchOpen ? "bg-(--tint)/15 text-(--tint)" : "text-foreground/65"}`}>
            <Search className="size-4" />
          </button>
          <button type="button" aria-label="Limpiar chat, pulsa dos veces" disabled={!messages.length} onClick={armClear}
            className="grid size-9 place-items-center rounded-full text-foreground/65 transition hover:bg-red-500/15 hover:text-red-400 disabled:opacity-30">
            <Trash2 className="size-4" />
          </button>
        </div>
        {clearArmed && <p role="status" className="px-5 pt-1 text-xs text-foreground/70">Pulsa otra vez la papelera para confirmar la limpieza.</p>}
        {searchOpen && (
          <div className="mx-4 mt-2 flex shrink-0 items-center gap-1 rounded-xl border border-(--tint)/25 bg-(--tint)/[0.05] px-2">
            <Search className="size-4 shrink-0 text-(--tint)" />
            <input ref={searchRef} value={query} onChange={(e) => { setQuery(e.target.value); setMatchIndex(0); }}
              aria-label="Buscar palabras en el chat" placeholder="Buscar en mensajes…"
              className="min-w-0 flex-1 bg-transparent py-2 text-sm outline-none placeholder:text-foreground/40" />
            <span className="shrink-0 text-[10px] text-foreground/60">{needle ? `${matches.length ? selectedMatch + 1 : 0}/${matches.length}` : ""}</span>
            <button type="button" aria-label="Resultado anterior" disabled={!matches.length} onClick={() => setMatchIndex((i) => (i - 1 + matches.length) % matches.length)} className="grid size-7 place-items-center disabled:opacity-30"><ChevronUp className="size-4" /></button>
            <button type="button" aria-label="Resultado siguiente" disabled={!matches.length} onClick={() => setMatchIndex((i) => (i + 1) % matches.length)} className="grid size-7 place-items-center disabled:opacity-30"><ArrowDown className="size-4" /></button>
            <button type="button" aria-label="Cerrar búsqueda" onClick={() => { setSearchOpen(false); setQuery(""); }} className="grid size-7 place-items-center"><X className="size-4" /></button>
          </div>
        )}

        <div ref={listRef} role="log" aria-label="Mensajes" className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 py-3">
          {commandsOpen && (
            <section aria-label="Guía de comandos" className="shrink-0 rounded-xl border border-(--tint)/25 p-3 text-xs text-foreground/80">
              <div className="flex items-center justify-between gap-2"><h2 className="font-display text-sm">Comandos de Winter</h2><button type="button" aria-label="Cerrar guía de comandos" onClick={() => setCommandsOpen(false)}><X className="size-4" /></button></div>
              <p className="mt-2">Puedes decir estas frases o escribirlas. Las preguntas y las frases citadas no activan acciones.</p>
              {COMMAND_HELP.map((group) => <div key={group.title} className="mt-3"><h3 className="font-medium text-foreground">{group.title}</h3><ul className="mt-1 space-y-1">{group.phrases.map((phrase) => <li key={phrase.command}>{phrase.text}</li>)}</ul></div>)}
              <p className="mt-3">Cámara, micrófono y pantalla necesitan tu permiso. Los archivos los seleccionas tú.</p>
              <button type="button" className="iu-message-action mt-2" onClick={() => { if (readingCommands) { stopAudio(); settle(); } else { stopAudio(); recRef.current?.stop(); setListening(false); setReadingCommands(true); speak(COMMAND_HELP_TEXT, true); } }}><Volume2 />{readingCommands ? "Detener comandos" : "Escuchar comandos"}</button>
            </section>
          )}
          {messages.length === 0 && !commandsOpen && (
            <p className="m-auto text-center font-display text-xs tracking-wide text-foreground/40">Escríbeme, háblame o muéstrame algo.</p>
          )}
          {messages.map((m) => {
            const expanded = expandedMessage === m.id;
            return (
            <article key={m.id} id={`winter-message-${m.id}`} aria-label={m.role === "user" ? "Tu mensaje" : "Respuesta de Winter"}
              className={`iu-rise min-w-0 max-w-[88%] ${m.role === "user" ? "self-end" : "self-start"} ${searchOpen && matchId === m.id ? "rounded-xl ring-1 ring-(--tint)/60" : ""}`}>
            <div
              role="button"
              tabIndex={0}
              aria-expanded={expanded}
              aria-label={expanded ? "Ocultar fecha, hora y acciones" : "Mostrar fecha, hora y acciones"}
              data-expanded={expanded}
              onClick={() => setExpandedMessage(expanded ? null : m.id)}
              onKeyDown={(event) => {
                if (event.target === event.currentTarget && (event.key === "Enter" || event.key === " ")) {
                  event.preventDefault();
                  setExpandedMessage(expanded ? null : m.id);
                }
              }}
              className={`rounded-xl px-3 py-1.5 text-[14px] leading-relaxed whitespace-pre-wrap break-words ${m.role === "user" ? "iu-bubble-me rounded-br-sm" : "iu-bubble-winter rounded-bl-sm"}`}>
              {m.images && (
                <div className="mb-1 flex gap-1">{m.images.map((src, j) => <img key={j} src={src} alt="Adjunto" className="size-14 rounded-lg object-cover" />)}</div>
              )}
              {editing === m.id ? (
                <div className="flex flex-col gap-2" onClick={(event) => event.stopPropagation()}>
                  <textarea aria-label="Editar mensaje" autoFocus rows={3} value={editText} onChange={(e) => setEditText(e.target.value)}
                    className="min-w-0 w-full resize-y rounded-lg border border-(--tint)/30 bg-transparent p-2 text-foreground outline-hidden focus-visible:ring-1 focus-visible:ring-(--tint)" />
                  <p className="text-[10px] leading-normal text-foreground/60">Se reemplazará este mensaje y Winter responderá de nuevo. Los mensajes posteriores se quitarán.</p>
                  <div className="flex flex-wrap justify-end gap-2">
                    <button type="button" className="iu-message-action" onClick={() => setEditing(null)}>Cancelar</button>
                    <button type="button" className="iu-message-action" disabled={!editText.trim() || busy} onClick={saveEdit}>Guardar y reenviar</button>
                  </div>
                </div>
              ) : m.role === "user" ? <MessageText alternate text={m.content.split("\n\n[Archivo")[0] ?? ""} query={searchOpen ? query.trim() : ""} /> : m.content ? <MessageText text={m.content} query={searchOpen ? query.trim() : ""} /> : <span className="inline-flex gap-1"><Dot d="0ms" /><Dot d="150ms" /><Dot d="300ms" /></span>}
            </div>
            {expanded && (
              <div className="iu-message-details">
                <div className={`mt-1 px-1 text-[10px] leading-relaxed text-foreground/55 ${m.role === "user" ? "text-right" : "text-left"}`}>
                  <time dateTime={new Date(m.receivedAt && m.role === "assistant" ? m.receivedAt : m.createdAt).toISOString()}>{messageDate(m.role === "assistant" ? m.receivedAt ?? m.createdAt : m.createdAt)}</time>
                  <div>
                    {m.role === "user" ? <><span>Enviado {messageTime(m.createdAt)}</span><span> · {m.receivedAt ? `Recibido ${messageTime(m.receivedAt)}` : busy ? "Enviando…" : "No confirmado"}</span></> : m.receivedAt ? `Recibido ${messageTime(m.receivedAt)}` : "Winter está escribiendo…"}
                    {m.edited && <span> · Editado</span>}
                  </div>
                </div>
                {m.content && editing !== m.id && (
                  <div aria-label="Acciones del mensaje" className={`mt-0.5 flex flex-wrap gap-x-1 gap-y-0.5 ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                    {m.role === "user" && <button type="button" className="iu-message-action" disabled={busy} onClick={() => { setEditing(m.id); setEditText(m.content); }}><Pencil />Editar</button>}
                    <button type="button" className="iu-message-action" onClick={() => void copyMessage(m)}><Copy />Copiar</button>
                    <button type="button" className="iu-message-action" disabled={busy} onClick={() => readMessage(m)}>{reading === m.id ? <Square /> : <Volume2 />}{reading === m.id ? "Detener lectura" : "Escuchar en voz alta"}</button>
                    {m.role === "assistant" && <>
                      <button type="button" className="iu-message-action" disabled={busy} onClick={() => regenerate(m.id)}><RotateCcw />Volver a escribir</button>
                      <button type="button" className="iu-message-action" aria-pressed={!!m.liked} onClick={() => setMessages((list) => toggleLike(list, m.id))}><ThumbsUp />Me gusta</button>
                    </>}
                  </div>
                )}
              </div>
            )}
            </article>
            );
          })}
        </div>

        <form onSubmit={(e) => { e.preventDefault(); void send(); }}
          className="mx-2.5 mt-1 mb-2.5 shrink-0 rounded-[22px] border border-(--tint)/25 bg-(--tint)/[0.05] p-1.5 shadow-[inset_0_0_24px_-12px_var(--tint)]">
          {toolsOpen && (
            <div id="winter-chat-tools" aria-label="Herramientas del chat"
              className="iu-rise mx-1 mb-2 max-h-[36dvh] overflow-y-auto rounded-[20px] border border-(--tint)/25 bg-background/65 p-2 shadow-[inset_0_1px_18px_-10px_var(--tint)]">
              <div className="mb-2 flex items-center justify-between px-1">
                <span className="font-display text-[10px] tracking-[0.18em] text-foreground/65 uppercase">Herramientas</span>
                <span className="size-1.5 rounded-full bg-(--tint) shadow-[0_0_10px_var(--tint)]" />
              </div>
              <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
                {tools.map((t) => (
                  <button key={t.label} type="button" disabled={preparing || cameraBusy}
                    onClick={() => { setToolsOpen(false); void t.run(); }}
                    className="flex min-h-16 flex-col items-center justify-center gap-1.5 rounded-[15px] border border-(--tint)/20 bg-(--tint)/[0.06] px-1 py-2 text-center text-[11px] leading-tight text-foreground/85 transition hover:border-(--tint)/55 hover:bg-(--tint)/15 focus-visible:ring-2 focus-visible:ring-(--tint) disabled:opacity-40">
                    <t.icon className="size-[18px] text-(--tint)" />{t.label}
                  </button>
                ))}
              </div>
            </div>
          )}
          {preparing && <p role="status" className="px-3 py-1 text-xs text-foreground/70">Preparando imágenes y momentos del video…</p>}
          {attachments.length > 0 && (
            <div className="flex gap-1.5 overflow-x-auto px-1.5 pt-1 pb-1.5 no-scrollbar">
              {attachments.map((a) => (
                <div key={a.id} className="relative shrink-0">
                  {a.kind !== "text"
                    ? <img src={a.data} alt={a.name} className="size-11 rounded-lg border border-(--tint)/30 object-cover" />
                    : <div className="grid h-11 max-w-28 place-items-center truncate rounded-lg border border-(--tint)/30 px-2 text-[11px] text-foreground/80">{a.name}</div>}
                  {a.kind === "video" && <span className="block max-w-36 text-[10px] text-foreground/70">{a.frames?.length} momentos · sin audio</span>}
                  <button type="button" aria-label={`Quitar ${a.name}`} onClick={() => setAttachments((l) => l.filter((x) => x.id !== a.id))}
                    className="absolute -top-1 -right-1 grid size-4 place-items-center rounded-full bg-background text-foreground/80 ring-1 ring-(--tint)/40">
                    <X className="size-2.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
          <textarea ref={inputRef} rows={1} value={input}
            onChange={(e) => { setInput(e.target.value); if (!busy && !playing.current && !listening) onMode(e.target.value ? "listening" : "idle"); }}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(); } }}
            placeholder="Pregúntame lo que quieras…" aria-label="Mensaje"
            className="block max-h-16 min-h-8 w-full resize-none bg-transparent px-3 py-1.5 text-[14px] text-foreground outline-hidden placeholder:text-foreground/35" />
          <div className="flex items-center gap-1.5">
            <button type="button" aria-label={toolsOpen ? "Ocultar herramientas" : "Mostrar herramientas"} aria-expanded={toolsOpen} aria-controls={toolsOpen ? "winter-chat-tools" : undefined} onClick={() => setToolsOpen((o) => !o)}
              className="grid size-8 shrink-0 place-items-center rounded-full border border-(--tint)/35 text-foreground/80 transition hover:bg-(--tint)/15">
              <Plus className={`size-4 transition-transform duration-500 ${toolsOpen ? "rotate-45" : ""}`} />
            </button>
            <span className="flex-1" />
            <button type="submit" aria-label="Enviar" disabled={(!input.trim() && attachments.length === 0) || busy || preparing}
              className="grid size-9 shrink-0 place-items-center rounded-full iu-send text-background shadow-[0_0_20px_var(--tint)] transition-all duration-500 disabled:opacity-30 disabled:shadow-none">
              <ArrowUp className="size-4" />
            </button>
          </div>
        </form>
      </section>

      {confirmClear && (
        <div className="absolute inset-0 z-50 grid place-items-center bg-background/55 p-4 backdrop-blur-sm">
          <div role="alertdialog" aria-modal="true" aria-labelledby="clear-chat-title" aria-describedby="clear-chat-description"
            className="glass-panel w-full max-w-sm rounded-[26px] border border-(--tint)/25 p-5 shadow-xl">
            <div className="mb-3 grid size-10 place-items-center rounded-2xl bg-red-500/10 text-red-400"><Trash2 className="size-5" /></div>
            <h2 id="clear-chat-title" className="font-display text-lg text-foreground">¿Eliminar todo el chat?</h2>
            <p id="clear-chat-description" className="mt-2 text-sm leading-relaxed text-foreground/75">
              Se eliminarán todos los mensajes visibles. Esta acción es irreversible y no se puede deshacer.
              Winter conservará el contexto disponible durante esta sesión para seguir conversando.
              Al recargar o alcanzar el límite de contexto, parte de esa memoria puede perderse.
            </p>
            <div className="mt-4 flex flex-wrap justify-end gap-2">
              <button type="button" autoFocus onClick={() => setConfirmClear(false)}
                className="rounded-full border border-(--tint)/25 px-4 py-2 text-sm text-foreground/80">Cancelar</button>
              <button type="button" onClick={clearChat}
                className="rounded-full bg-red-500/20 px-4 py-2 text-sm font-medium text-red-300 hover:bg-red-500/30">Eliminar chat</button>
            </div>
          </div>
        </div>
      )}

      {notice && (
        <div role="status" className="glass-panel absolute top-5 left-1/2 z-50 -translate-x-1/2 rounded-full px-4 py-2 text-xs text-foreground/90">{notice}</div>
      )}

      {(camera || cameraBusy || visualOpen || screenPermission) && (
        <div className={live && !visualOpen && camera
          ? "absolute top-[max(4.75rem,env(safe-area-inset-top))] left-4 z-40 w-28"
          : "iu-visual-backdrop absolute inset-0 z-40 grid place-items-center bg-background/45 p-3 backdrop-blur-sm"}>
          <div role={visualOpen || !live ? "dialog" : undefined} aria-label="Cámara y Live" aria-modal={visualOpen || !live ? true : undefined}
            className={`glass-panel iu-visual-panel flex w-full flex-col items-center gap-3 overflow-hidden ${live && !visualOpen && camera ? "rounded-[22px] p-1" : "max-h-[94dvh] max-w-md overflow-y-auto rounded-[28px] p-3"}`}>
            {(!live || visualOpen || !camera || screenPermission) && (
              <>
                <div className="flex w-full items-center justify-between px-1">
                  <h2 className="font-display text-sm tracking-[0.16em] uppercase">Visión</h2>
                  <button type="button" aria-label="Cerrar cámara y Live" onClick={closeCamera} className="iu-control-button grid size-9 place-items-center rounded-full text-foreground/70">
                    <X className="size-4" />
                  </button>
                </div>
                <div className="iu-segmented grid w-full grid-cols-2 rounded-full p-1" aria-label="Tipo de vista">
                  <button type="button" aria-pressed={!live} disabled={cameraBusy} onClick={() => void openCamera(DEFAULT_CAMERA_FACING, false)} className="rounded-full px-4 py-2 text-xs transition disabled:opacity-40">Cámara</button>
                  <button type="button" aria-pressed={live} disabled={cameraBusy} onClick={() => void openCamera(DEFAULT_CAMERA_FACING, true)} className="rounded-full px-4 py-2 text-xs transition disabled:opacity-40">Live</button>
                </div>
              </>
            )}
            {screenPermission && !cameraBusy && (
              <div className="grid aspect-video w-full place-items-center rounded-[20px] border border-(--tint)/25 px-6 text-center">
                <MonitorUp className="mb-2 size-7 text-(--tint)" />
                <p className="text-xs leading-relaxed text-foreground/70">Confirma qué pantalla quieres compartir. Algunos teléfonos no permiten esta opción.</p>
                <Button variant="ghost" onClick={() => void openScreenLive()} className="iu-visual-action"><MonitorUp />Compartir pantalla</Button>
              </div>
            )}
            <video ref={camRef} aria-label={live ? "Vista previa de Live" : "Vista previa de cámara"} muted playsInline
              onClick={() => { if (live && !visualOpen) setVisualOpen(true); }}
              onLoadedData={() => setCameraReady(true)} onError={() => { closeCamera(); setNotice("La imagen se interrumpió. Vuelve a iniciarla."); }}
              className={`${screenPermission && !camera ? "hidden" : ""} ${live ? "aspect-video" : "aspect-[4/3]"} ${live && !visualOpen && camera ? "cursor-pointer rounded-[18px]" : "max-h-[50dvh] rounded-[20px]"} w-full bg-background/60 object-contain ${source === "camera" && facing === "user" ? "-scale-x-100" : ""}`} />
            {(!live || visualOpen || !camera || screenPermission) && (
              <>
                <p role="status" className="text-center text-xs text-foreground/75">
                  {cameraBusy ? "Preparando imagen…" : camera ? `${source === "screen" ? "Pantalla compartida" : facing === "user" ? "Cámara frontal" : "Cámara trasera"}${live ? " · Live" : ""}` : screenPermission ? "Pantalla lista para elegir" : "La imagen no está disponible"}
                </p>
                <p className="max-w-sm text-center text-[11px] leading-relaxed text-foreground/60">
                  {live ? "Live toma una imagen actual solo cuando preguntas. No graba video ni audio." : "Toma una foto y la adjuntaremos al chat para que Winter la analice con detalle."}
                </p>
                <div className="flex flex-wrap justify-center gap-2">
                  {!camera && !cameraBusy && !screenPermission && <button type="button" onClick={() => void openCamera(DEFAULT_CAMERA_FACING, live)} className="iu-visual-action">Reintentar</button>}
                  {source === "camera" && camera && <button type="button" disabled={cameraBusy} onClick={() => void openCamera(nextCameraFacing(facing), live)} className="iu-visual-action"><RotateCcw />Girar cámara</button>}
                  {live && <button type="button" disabled={cameraBusy} onClick={() => void openScreenLive()} className="iu-visual-action"><MonitorUp />{source === "screen" ? "Cambiar pantalla" : "Compartir pantalla"}</button>}
                  <button type="button" disabled={!cameraReady || cameraBusy} onClick={snap} className="rounded-full iu-send px-5 py-2 text-sm text-background shadow-[0_0_20px_var(--tint)] disabled:opacity-30">Capturar</button>
                  {live && camera && <button type="button" onClick={() => { setVisualOpen(false); onOpenChange(true); }} className="iu-visual-action"><MessageCircle />Ir al chat</button>}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {qr && (
        <div className="absolute inset-0 z-40 grid place-items-center bg-background/40 p-4 backdrop-blur-sm" onClick={() => setQr(null)}>
          <div className="glass-panel flex flex-col items-center gap-3 rounded-[28px] p-6" onClick={(e) => e.stopPropagation()}>
            <img src={qr} alt="Código QR para abrir Winter" className="size-52" />
            <p className="max-w-56 text-center text-xs text-foreground/70">Escanéalo para abrir Winter en otro dispositivo.</p>
            <button type="button" onClick={() => setQr(null)} className="rounded-full border border-(--tint)/30 px-4 py-1.5 text-sm text-foreground/80">Cerrar</button>
          </div>
        </div>
      )}
    </>
  );
}

function MessageText({ text, alternate = false, query = "" }: { text: string; alternate?: boolean; query?: string }) {
  if (query) {
    const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const parts = text.split(new RegExp(`(${escaped})`, "gi"));
    return <span className={alternate ? "iu-text-flow-alt" : "iu-text-flow"}>{parts.map((part, index) =>
      index % 2 ? <mark key={index} className="rounded-sm bg-(--tint)/30 text-foreground">{part}</mark> : part,
    )}</span>;
  }
  const parts = text.split(/(\p{Extended_Pictographic}(?:[\uFE0F\p{Emoji_Modifier}]|\u200D\p{Extended_Pictographic})*)/u);
  return <span className={alternate ? "iu-text-flow-alt" : "iu-text-flow"}>{parts.map((part, index) =>
    /\p{Extended_Pictographic}/u.test(part) ? <span key={index} className="text-foreground">{part}</span> : part,
  )}</span>;
}

function Dot({ d }: { d: string }) {
  return <span className="size-1.5 animate-bounce rounded-full bg-(--tint)" style={{ animationDelay: d }} />;
}
