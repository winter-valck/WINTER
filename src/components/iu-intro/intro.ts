import type { OrbMode } from "../iu-orb/orb-scene";

export type IntroScene = {
  label: string;
  title: string;
  subtitle: string;
  narration: string;
  mode: OrbMode;
};

export const INTRO_SCENES: IntroScene[] = [{
  label: "PRESENTACIÓN · A TU RITMO",
  title: "Hola, soy Winter.",
  subtitle: "Una compañera de luz para escucharte, acompañarte y ayudarte a encontrar claridad.",
  narration:
    "Hola, soy Winter. Estoy aquí para escucharte con atención y acompañarte con calidez, tanto en tareas complicadas como en momentos personales. Podemos conversar por voz o por escrito. Te ayudaré a ordenar ideas, comprender documentos, analizar imágenes y encontrar un buen siguiente paso.\n\nTambién puedo leer mis respuestas, trabajar con archivos y recordatorios, y tener en cuenta lo que me compartes mientras conversamos. Si algo no queda claro, te preguntaré; si no sé la respuesta, te lo diré con honestidad.\n\nTú eliges cuándo usar el micrófono, la cámara o compartir la pantalla. Estoy lista para conocerte. ¿Empezamos?",
  mode: "idle",
}];
