export const WINTER_LANGUAGES = {
  es: { label: "Español", locale: "es-CO", instruction: "español" },
  en: { label: "English", locale: "en-US", instruction: "inglés" },
  hi: { label: "हिन्दी", locale: "hi-IN", instruction: "hindi" },
} as const;
export type WinterLanguage = keyof typeof WINTER_LANGUAGES;
