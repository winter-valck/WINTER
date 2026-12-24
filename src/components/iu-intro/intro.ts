import type { OrbMode } from "../iu-orb/orb-scene";

export type IntroScene = {
  label: string;
  title: string;
  subtitle: string;
  narration: string;
  mode: OrbMode;
};

export const INTRO_SCENES: IntroScene[] = [{
  label: "HOLA, SOY WINTER",
  title: "Hola, soy Winter.",
  subtitle: "Una compañera de luz para escucharte, acompañarte y ayudarte a pensar.",
  narration:
    "Estoy aquí para escucharte con atención, conversar contigo y acompañarte en tareas complicadas y momentos personales. Puedes hablarme o escribirme con naturalidad. Te ayudaré a ordenar ideas, comprender documentos, analizar fotos o lo que decidas mostrarme, y encontrar pasos claros cuando algo se sienta difícil. Puedo conversar por voz, leer mis respuestas, ayudarte con archivos y recordatorios, y aprender de lo que me cuentas durante la conversación. Responderé con calidez y lógica, pediré claridad si algo no se entiende y reconoceré cuando no tenga la información. Tú eliges cuándo activar el micrófono, la cámara o compartir la pantalla. Estoy lista para conocerte y acompañarte. ¿Empezamos?",
  mode: "idle",
}];
