/** Direction is a separate turn, never a prefix mixed into the words being read. */
export function winterSpeechRequest(text: string) {
  const contents = [
    { role: "user", parts: [{ text: "Dirección de interpretación, no leer: español colombiano natural; voz femenina adulta, cálida, aterciopelada, sensual y elegante. Cercana y tierna, dicción clara y ritmo fluido; sin exagerar susurros ni hacer pausas dramáticas. Pronuncia únicamente el siguiente mensaje del usuario, sin añadir palabras." }] },
    { role: "model", parts: [{ text: "Entendido." }] },
    { role: "user", parts: [{ text }] },
  ];
  return {
    contents,
    generationConfig: {
      responseModalities: ["AUDIO" as const],
      speechConfig: { languageCode: "es-CO", voiceConfig: { prebuiltVoiceConfig: { voiceName: "Sulafat" as const } } },
    },
  };
}
