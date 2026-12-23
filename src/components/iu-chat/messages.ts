export type Msg = {
  id: number;
  role: "user" | "assistant";
  content: string;
  createdAt: number;
  receivedAt?: number;
  images?: string[];
  visualContext?: string;
  edited?: boolean;
  liked?: boolean;
};

export function messageDate(timestamp: number, now = Date.now()) {
  const date = new Date(timestamp);
  const today = new Date(now);
  const day = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  const ago = Math.round((day(today) - day(date)) / 86400000);
  const calendar = new Intl.DateTimeFormat("es", {
    day: "numeric", month: "long", ...(date.getFullYear() !== today.getFullYear() ? { year: "numeric" as const } : {}),
  }).format(date);
  const relative = ago === 0 ? "Hoy" : ago === 1 ? "Ayer" : ago === 2 ? "Anteayer" : new Intl.DateTimeFormat("es", { weekday: "long" }).format(date);
  return `${relative} · ${calendar}`;
}

export const messageTime = (timestamp: number) => new Intl.DateTimeFormat("es", { hour: "2-digit", minute: "2-digit", hour12: false }).format(timestamp);

// Editing starts a new conversation branch; old replies must not survive it.
export function editedHistory(messages: Msg[], id: number, text: string, now: number): Msg[] | null {
  const index = messages.findIndex((m) => m.id === id && m.role === "user");
  const original = messages[index];
  if (!original || !text.trim()) return null;
  const { receivedAt: _received, ...rest } = original;
  return [...messages.slice(0, index), { ...rest, content: text.trim(), createdAt: now, edited: true }];
}

export function regenerationHistory(messages: Msg[], id: number): Msg[] | null {
  const index = messages.findIndex((m) => m.id === id && m.role === "assistant");
  return index > 0 ? messages.slice(0, index) : null;
}

export const toggleLike = (messages: Msg[], id: number) => messages.map((m) => m.id === id && m.role === "assistant" ? { ...m, liked: !m.liked } : m);

/** Retain available conversation details, with bounded text and recent visual context. */
export function requestMessages(messages: Msg[]) {
  let imageBudget = 12;
  let textBudget = 60000;
  const selected = [];
  for (const [index, m] of messages.slice(-40).reverse().entries()) {
    const images = index < 12 && m.images && m.images.length <= imageBudget ? m.images : undefined;
    if (images) imageBudget -= images.length;
    const context = m.visualContext ? `\n${m.visualContext}` : "";
    const omitted = m.images?.length && !images ? "\n[Imágenes anteriores ya no disponibles: pide reenviarlas si necesitas comprobar detalles.]" : "";
    const full = m.content + context + omitted;
    if (selected.length && full.length > textBudget) break;
    const content = full.slice(0, Math.min(30000, textBudget));
    textBudget -= content.length;
    selected.push({ role: m.role, content, ...(images ? { images } : {}) });
  }
  return selected.reverse();
}

/** Release complete clauses immediately, or a bounded phrase on long unpunctuated output. */
export function nextSpeechPhrase(text: string): string | null {
  // Wait for the following separator: a streamed trailing dot may still be a decimal.
  const sentence = text.match(/^[\s\S]*?[.!?…:;]\s/);
  if (sentence && sentence[0].trim().length > 2) return sentence[0];
  if (text.length >= 55) {
    const clause = text.match(/^[\s\S]*?,(?:\s|$)/);
    if (clause && clause[0].trim().length > 2) return clause[0];
  }
  if (text.length >= 160) {
    const end = text.lastIndexOf(" ", 160);
    if (end > 0) return text.slice(0, end + 1);
  }
  return null;
}

export function speechChunks(text: string): string[] {
  const clean = text.replace(/[\p{Extended_Pictographic}\p{Emoji_Modifier}\u{FE0F}\u{200D}]/gu, "").trim();
  const chunks: string[] = [];
  let remaining = clean;
  while (remaining.length > 360) {
    const sentence = remaining.slice(0, 360).match(/[.!?…](?=\s)/g);
    const punctuation = sentence?.at(-1);
    const boundary = punctuation ? remaining.slice(0, 360).lastIndexOf(punctuation) + 1 : 0;
    const space = remaining.lastIndexOf(" ", 360);
    const end = boundary >= 100 ? boundary : space > 0 ? space : 360;
    chunks.push(remaining.slice(0, end));
    remaining = remaining.slice(end).trimStart();
  }
  if (remaining) chunks.push(remaining);
  return chunks;
}