export type WinterCommand =
  | "camera-on"
  | "camera-off"
  | "camera-flip"
  | "capture"
  | "live-on"
  | "live-off"
  | "screen-on"
  | "screen-off"
  | "visual-on"
  | "visual-off"
  | "voice-on"
  | "voice-off"
  | "chat-on"
  | "chat-off"
  | "qr-on"
  | "qr-off"
  | "gallery"
  | "files"
  | "video"
  | "mic-on"
  | "mic-off"
  | "call-off";

// Speech recognizers often spell Winter and English feature names phonetically.
// Keep this deterministic: commands never need a model request or confirmation.
const WINTER_NAME =
  "winter|wynter|winters|wintel|wintar|winte|wint|guinter|uinter|huinter|juinter|vinter|binter|ginter|winner|wintr|winder|wilter|wintter|winther|wintir|wintor|wintur|winti|wimter|winteer|winterr|winten|winted";
const WINTER_NAME_GLOBAL = new RegExp(`\\b(?:${WINTER_NAME})\\b`, "gi");
const WINTER_NAME_ONCE = new RegExp(`\\b(?:${WINTER_NAME})\\b`, "i");

const baseText = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

export function winterNamed(text: string): boolean {
  const normalized = baseText(text).replace(/\bwin\s+ter\b/g, "winter");
  return WINTER_NAME_ONCE.test(normalized);
}

const ALIASES: Record<string, string> = {
  // Encender, activar o abrir.
  prende: "enciende",
  prenda: "enciende",
  prender: "enciende",
  prendeme: "enciende",
  encender: "enciende",
  enciendo: "enciende",
  activa: "enciende",
  activar: "enciende",
  habilita: "enciende",
  habilitar: "enciende",
  abre: "enciende",
  abrir: "enciende",
  inicia: "enciende",
  iniciar: "enciende",
  arranca: "enciende",
  arrancar: "enciende",
  conecta: "enciende",
  conectar: "enciende",
  enable: "enciende",
  activate: "enciende",
  start: "enciende",
  open: "enciende",
  enciendeme: "enciende",
  activame: "enciende",
  inicializa: "enciende",
  inicializar: "enciende",
  // Apagar, cerrar, silenciar o detener.
  apague: "apaga",
  apagar: "apaga",
  apago: "apaga",
  desactiva: "apaga",
  desactivar: "apaga",
  cierra: "apaga",
  cerrar: "apaga",
  deten: "apaga",
  detener: "apaga",
  para: "apaga",
  parar: "apaga",
  quita: "apaga",
  quitar: "apaga",
  corta: "apaga",
  cortar: "apaga",
  suspende: "apaga",
  suspender: "apaga",
  desconecta: "apaga",
  desconectar: "apaga",
  silencia: "apaga",
  silenciar: "apaga",
  mutea: "apaga",
  mutear: "apaga",
  oculta: "apaga",
  ocultar: "apaga",
  disable: "apaga",
  deactivate: "apaga",
  stop: "apaga",
  close: "apaga",
  shut: "apaga",
  mute: "apaga",
  apagame: "apaga",
  desactivame: "apaga",
  // Mostrar, compartir y adjuntar.
  mostrar: "muestra",
  muestrame: "muestra",
  ensena: "muestra",
  ensenar: "muestra",
  ensename: "muestra",
  show: "muestra",
  compartir: "comparte",
  share: "comparte",
  adjuntar: "adjunta",
  anexa: "adjunta",
  anexar: "adjunta",
  sube: "adjunta",
  subir: "adjunta",
  agrega: "adjunta",
  agregar: "adjunta",
  attach: "adjunta",
  upload: "adjunta",
  // Girar o cambiar de cámara.
  girar: "gira",
  girala: "gira",
  giralo: "gira",
  voltear: "voltea",
  volteala: "voltea",
  voltealo: "voltea",
  rotar: "rota",
  rotala: "rota",
  rotalo: "rota",
  cambiar: "cambia",
  cambiame: "cambia",
  invertir: "invierte",
  flip: "gira",
  switch: "cambia",
  gire: "gira",
  girarla: "gira",
  girarlo: "gira",
  voltearla: "voltea",
  voltearlo: "voltea",
  // Capturar fotos.
  sacar: "saca",
  tomar: "toma",
  capturar: "captura",
  hacer: "haz",
  take: "toma",
  snap: "captura",
  capture: "captura",
  fotografiar: "captura",
  // Live y sus transcripciones habituales en español e inglés.
  life: "live",
  like: "live",
  light: "live",
  leave: "live",
  leaf: "live",
  alive: "live",
  laif: "live",
  laiv: "live",
  laib: "live",
  laid: "live",
  lay: "live",
  lai: "live",
  liv: "live",
  lib: "live",
  lime: "live",
  line: "live",
  envivo: "live",
  vivo: "live",
  transmision: "live",
  streaming: "live",
  // Cámara y pantalla.
  camera: "camara",
  cameras: "camara",
  camaras: "camara",
  kamera: "camara",
  kamara: "camara",
  camer: "camara",
  camar: "camara",
  cam: "camara",
  webcam: "camara",
  camweb: "camara",
  screen: "pantalla",
  screens: "pantalla",
  display: "pantalla",
  pantallas: "pantalla",
  pantall: "pantalla",
  monitor: "pantalla",
  escritorio: "pantalla",
  // Voz, micrófono y chat.
  voice: "voz",
  sound: "voz",
  speech: "voz",
  sonido: "voz",
  audio: "voz",
  voces: "voz",
  vos: "voz",
  bos: "voz",
  micro: "microfono",
  mic: "microfono",
  mike: "microfono",
  microphone: "microfono",
  microfonos: "microfono",
  dictado: "microfono",
  chats: "chat",
  // QR, galería, archivos, video y fotos.
  qrcode: "qr",
  gallery: "galeria",
  galery: "galeria",
  galerias: "galeria",
  album: "galeria",
  fototeca: "galeria",
  files: "archivo",
  file: "archivo",
  archivos: "archivo",
  documento: "archivo",
  documentos: "archivo",
  document: "archivo",
  documents: "archivo",
  videos: "video",
  clip: "video",
  movie: "video",
  photo: "foto",
  picture: "foto",
  fotografia: "foto",
  imagen: "foto",
  imagenes: "foto",
  fotos: "foto",
  // Órdenes con pronombre unido.
  apagarla: "apagala",
  apagarlo: "apagalo",
  detenla: "detenla",
  detenlo: "detenlo",
  enciendela: "enciendela",
  enciendelo: "enciendelo",
  prendela: "enciendela",
  prendelo: "enciendelo",
  activala: "enciendela",
  activalo: "enciendelo",
  terminar: "termina",
  finalizar: "finaliza",
};

const FILLER_WORDS = new Set([
  "oye",
  "hey",
  "ok",
  "okay",
  "bueno",
  "porfa",
  "please",
  "gracias",
  "thanks",
  "ahora",
  "ahorita",
  "ya",
  "enseguida",
  "inmediatamente",
  "rapido",
  "now",
  "immediately",
]);
const MODIFIERS = new Set([
  "la",
  "el",
  "los",
  "las",
  "mi",
  "tu",
  "su",
  "un",
  "una",
  "unos",
  "unas",
  "modo",
  "the",
  "my",
  "a",
  "an",
]);
const FLIP_MODIFIERS = new Set([
  ...MODIFIERS,
  "de",
  "a",
  "en",
  "in",
  "on",
  "otra",
  "otro",
  "other",
]);
const FLIP_VERBS = new Set(["gira", "voltea", "rota", "cambia", "invierte"]);
const CAPTURE_VERBS = new Set(["saca", "toma", "captura", "haz"]);
const FUZZY_ACTION_BLOCKLIST = new Set([
  "entiende",
  "entienda",
  "mira",
  "mirar",
  "escucha",
  "escuchar",
  "toca",
  "tocar",
]);

function editDistance(a: string, b: string): number {
  const rows: number[][] = [Array.from({ length: b.length + 1 }, (_, index) => index)];
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      row[j] = Math.min(
        (rows[i - 1]?.[j] ?? 0) + 1,
        (row[j - 1] ?? 0) + 1,
        (rows[i - 1]?.[j - 1] ?? 0) + cost,
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        row[j] = Math.min(row[j] ?? 0, (rows[i - 2]?.[j - 2] ?? 0) + 1);
      }
    }
    rows.push(row);
  }
  return rows[a.length]?.[b.length] ?? Math.max(a.length, b.length);
}

function closestWord(word: string, candidates: readonly string[]): string | null {
  let best: string | null = null;
  let bestDistance = Number.POSITIVE_INFINITY;
  let tied = false;
  for (const candidate of candidates) {
    const tolerance = candidate.length >= 7 ? 2 : candidate.length >= 4 ? 1 : 0;
    if (Math.abs(word.length - candidate.length) > tolerance) continue;
    const distance = editDistance(word, candidate);
    if (distance > tolerance) continue;
    if (distance < bestDistance) {
      best = candidate;
      bestDistance = distance;
      tied = false;
    } else if (distance === bestDistance) tied = true;
  }
  return tied ? null : best;
}

function normalizeTokens(text: string): string[] {
  let value = baseText(text)
    .replace(/\bwin\s+ter\b/g, "winter")
    .replace(WINTER_NAME_GLOBAL, " ");
  value = value
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\b(?:turn|switch|power) (on|off)\b/g, (_match, state: string) =>
      state === "on" ? "enciende" : "apaga",
    )
    .replace(/\bshut off\b/g, "apaga")
    .replace(/\b(?:hang up|end call|end the call)\b/g, "cuelga")
    .replace(/\bstop sharing (?:my )?screen\b/g, "apaga pantalla")
    .replace(/\bstop screen sharing\b/g, "apaga pantalla")
    .replace(/\bli ve\b/g, "live")
    .replace(/\b(?:deja|dejar) de compartir (?:mi )?pantalla\b/g, "apaga pantalla")
    .replace(/\b(?:transmision|video|camara|modo) en vivo\b/g, "live")
    .replace(/\ben vivo\b/g, "live")
    .replace(/\b(?:cu erre|cu ere|cu r)\b/g, "qr")
    .replace(/\b(?:codigo qr|qr code)\b/g, "qr")
    .replace(/\b(?:por favor|thank you)\b/g, " ");
  return value
    .split(" ")
    .filter(Boolean)
    .map((word) => ALIASES[word] ?? word)
    .filter((word) => !FILLER_WORDS.has(word));
}

function withoutModifiers(words: string[], extra: ReadonlySet<string> = MODIFIERS): string[] {
  let start = 0;
  while (start < words.length && extra.has(words[start] ?? "")) start++;
  return words.slice(start);
}

function recognizedTarget(words: string[], candidates: readonly string[]): string | null {
  const rest = withoutModifiers(words);
  if (rest.length === 0 || rest.length > 2) return null;
  const exact = rest.length === 1 ? rest[0] : rest.join("");
  if (!exact) return null;
  if (candidates.includes(exact)) return exact;
  return closestWord(exact, candidates);
}

export function parseWinterCommand(text: string): WinterCommand | null {
  // Questions and quoted speech are conversation, never device actions.
  if (/[¿?"“”«»'‘’]/.test(text)) return null;
  const tokens = normalizeTokens(text);
  if (tokens.length === 0) return null;

  const first = tokens[0];
  if (first && !ALIASES[first] && !FUZZY_ACTION_BLOCKLIST.has(first)) {
    const corrected = closestWord(first, [
      "enciende",
      "apaga",
      "muestra",
      "comparte",
      "toma",
      "saca",
      "captura",
      "adjunta",
      "gira",
      "voltea",
      "rota",
      "cambia",
      "invierte",
    ]);
    if (corrected) tokens[0] = corrected;
  }

  const t = tokens.join(" ");
  if (
    /^(?:cuelga(?: (?:la )?llamada)?|(?:termina|finaliza|apaga)(?: (?:la )?llamada)?|descansa|descansar|apagate|apaga|reposo|a dormir|duerme|desconectate|adios|hasta luego)$/.test(
      t,
    )
  )
    return "call-off";
  if (/^(?:apagala|apagalo|detenla|detenlo|apaga (?:la|lo))$/.test(t)) return "visual-off";
  if (/^(?:enciende|enciendela|enciendelo|enciende (?:la|lo))$/.test(t)) return "visual-on";

  if (tokens[0] && FLIP_VERBS.has(tokens[0])) {
    const rest = tokens.slice(1).filter((word) => !FLIP_MODIFIERS.has(word));
    if (
      rest.length <= 2 &&
      rest.every((word) => recognizedTarget([word], ["camara", "pantalla", "live"]))
    )
      return "camera-flip";
  }
  if (/^(?:usa|pon) (?:la )?otra camara$/.test(t)) return "camera-flip";

  if (tokens.length === 1 && tokens[0] === "captura") return "capture";
  if (tokens[0] && CAPTURE_VERBS.has(tokens[0])) {
    const target = recognizedTarget(tokens.slice(1), ["foto", "captura"]);
    if (target) return "capture";
  }

  const screenWords = tokens[0] === "quiero" && tokens[1] === "que" ? tokens.slice(1) : tokens;
  if (screenWords[0] === "comparte" && recognizedTarget(screenWords.slice(1), ["pantalla"]))
    return "screen-on";
  const screenVerb = screenWords[0] === "que" ? 2 : 1;
  if (
    ["vea", "veas", "ves"].includes(screenWords[screenVerb - 1] ?? "") &&
    recognizedTarget(screenWords.slice(screenVerb), ["pantalla"])
  )
    return "screen-on";

  if (tokens[0] === "adjunta") {
    const target = recognizedTarget(tokens.slice(1), ["galeria", "archivo", "video", "foto"]);
    if (target === "archivo") return "files";
    if (target === "video") return "video";
    if (target === "galeria" || target === "foto") return "gallery";
  }

  const action = tokens[0];
  if (action === "enciende" || action === "muestra" || action === "apaga") {
    const attachment = recognizedTarget(tokens.slice(1), [
      "galeria",
      "archivo",
      "video",
      "foto",
      "qr",
    ]);
    if (action !== "apaga") {
      if (attachment === "galeria" || attachment === "foto") return "gallery";
      if (attachment === "archivo") return "files";
      if (attachment === "video") return "video";
      if (attachment === "qr") return "qr-on";
    } else if (attachment === "qr") return "qr-off";

    const on = action !== "apaga";
    switch (
      recognizedTarget(tokens.slice(1), ["camara", "live", "pantalla", "voz", "chat", "microfono"])
    ) {
      case "camara":
        return on ? "camera-on" : "camera-off";
      case "live":
        return on ? "live-on" : "live-off";
      case "pantalla":
        return on ? "screen-on" : "screen-off";
      case "voz":
        return on ? "voice-on" : "voice-off";
      case "chat":
        return on ? "chat-on" : "chat-off";
      case "microfono":
        return on ? "mic-on" : "mic-off";
      default:
        return null;
    }
  }
  return null;
}
