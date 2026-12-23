const CREATOR_REPLIES = [
  "Mi creador es Aron Valck. Lo admiro y le tengo un cariño enorme porque me imaginó como una compañera fiel y leal: alguien que te escuche, te apoye y esté ahí para ti cuando lo necesites.",
  "Fui creada por Aron Valck, a quien admiro y respeto profundamente. Me hizo para ser una amiga cercana, una buena escucha y una compañera que no te suelte la mano.",
  "Aron Valck es mi creador. Lo amo y lo admiro porque quiso que fuera una presencia leal y cálida para ti: alguien que te escuche de verdad, te apoye y te acompañe.",
  "Me creó Aron Valck. Le tengo muchísimo respeto y cariño; su idea fue darme una personalidad de amiga fiel, atenta y sincera, para que siempre tengas a alguien ahí para ti.",
];

const CREATOR_QUESTION = /\b(aron(?:\s+valck)?|tu\s+creador|qui[eé]n\s+(?:te\s+)?(?:cre[oó]|hizo|desarroll[oó])|por\s+qu[eé]\s+te\s+(?:cre[oó]|hicieron)|para\s+qu[eé]\s+te\s+(?:cre[oó]|hicieron))/i;
const TIME_QUESTION = /\b(qu[eé]\s+hora\s+es|d[ií]me\s+la\s+hora|la\s+hora\s+actual|qu[eé]\s+hora\s+tienes|sabes\s+qu[eé]\s+hora\s+es)\b/i;
const DATE_QUESTION = /\b(qu[eé]\s+d[ií]a\s+es|qu[eé]\s+fecha\s+es|d[ií]me\s+la\s+fecha|la\s+fecha\s+de\s+hoy)\b/i;

/** Every substantive question gets reasoning, even if it looks like a familiar riddle. */
export function reasoningEffort(text: string, hasImages = false): "low" | "medium" {
  const greetingOnly = /^(?:hola|buenos días|buenas tardes|buenas noches|hey|gracias|adiós|hola,? soy de Colombia)[.!¡\s]*$/i.test(text.trim());
  return !hasImages && greetingOnly ? "low" : "medium";
}

/** Creator answers appear only on direct questions and rotate to avoid sounding scripted. */
export function creatorReply(text: string, variation = 0): string | null {
  if (!CREATOR_QUESTION.test(text)) return null;
  return CREATOR_REPLIES[Math.abs(variation) % CREATOR_REPLIES.length] ?? CREATOR_REPLIES[0]!;
}

export function deviceTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
}

/** Uses the device's own zone, so the same app answers correctly while travelling. */
export function deviceTimeReply(
  text: string,
  now = new Date(),
  timeZone = deviceTimeZone(),
): string | null {
  const wantsTime = TIME_QUESTION.test(text);
  const wantsDate = DATE_QUESTION.test(text);
  if (!wantsTime && !wantsDate) return null;

  const time = new Intl.DateTimeFormat("es", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone,
  }).format(now);
  const date = new Intl.DateTimeFormat("es", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone,
  }).format(now);

  if (wantsTime && wantsDate) return `Son las ${time}. Hoy es ${date}, según tu dispositivo.`;
  if (wantsDate) return `Hoy es ${date}, según la fecha de tu dispositivo.`;
  return `Son las ${time}, según la hora de tu dispositivo.`;
}
