import type { OrbMode } from "../iu-orb/orb-scene";

export const INTRO_COOKIE = "winter_introduction_seen";
export const hasSeenIntroduction = (cookies: string) =>
  cookies.split(";").some((entry) => entry.trim() === `${INTRO_COOKIE}=1`);
export type IntroDetail = {
  icon:
    | "message"
    | "voice"
    | "phone"
    | "camera"
    | "live"
    | "screen"
    | "command"
    | "attachment"
    | "qr"
    | "shield"
    | "touch"
    | "chat";
  title: string;
  description: string;
};

export type IntroScene = {
  label: string;
  title: string;
  subtitle: string;
  narration: string;
  mode: OrbMode;
  example?: string;
  details?: IntroDetail[];
};

export const INTRO_SCENES: IntroScene[] = [
  {
    label: "TU COMPAÑERA",
    title: "Soy Winter.",
    subtitle: "Una compañera de luz: cálida al escucharte, lógica al responder.",
    narration:
      "Soy Winter. Una compañera de luz, creada para escucharte con atención, responderte con claridad y acompañarte en lo que necesites. Puedes hablarme con naturalidad, como lo harías con alguien de confianza. Antes de responder, compruebo las premisas y busco coherencia. No me guío por casualidades ni respuestas comunes: uso la lógica para reconocer dobles sentidos y preguntas trampa, y te pido aclaraciones si algo es ambiguo.",
    mode: "idle",
  },
  {
    label: "CONVERSACIÓN NATURAL",
    title: "Hablemos como tú prefieras.",
    subtitle: "Por voz o por escrito. Con respuestas que también puedes escuchar.",
    narration:
      "Podemos conversar por escrito en el chat o por voz durante una llamada. Mis respuestas pueden leerse en voz alta y mi cuerpo reacciona mientras te escucho, pienso y hablo. Tú decides cómo quieres comunicarte en cada momento.",
    mode: "speaking",
    details: [
      { icon: "message", title: "Chat", description: "Escribe, edita y vuelve a preguntar." },
      { icon: "voice", title: "Voz", description: "Escucha mis respuestas o siléncialas." },
      { icon: "phone", title: "Llamada", description: "Háblame sin usar las manos." },
    ],
  },
  {
    label: "VISIÓN COMPARTIDA",
    title: "Muéstrame lo que ves.",
    subtitle: "Una foto, una imagen actual de tu cámara o tu pantalla.",
    narration:
      "Con Cámara, tomas una foto y la adjuntas a nuestra conversación. Con Live, tomo una imagen actual de la cámara o de la pantalla solamente cuando haces una pregunta. Así puedes mostrarme un objeto, un documento o aquello en lo que estás trabajando.",
    mode: "thinking",
    details: [
      { icon: "camera", title: "Cámara", description: "Captura una foto para el chat." },
      { icon: "live", title: "Live", description: "Una imagen actual en cada pregunta." },
      { icon: "screen", title: "Pantalla", description: "Comparte solo lo que autorices." },
    ],
  },
  {
    label: "COMANDOS Y ARCHIVOS",
    title: "Pídemelo con tu voz.",
    subtitle: "Órdenes inmediatas, sin frases rígidas y sin esperar una respuesta del modelo.",
    narration:
      "Puedes pedirme que encienda o apague la cámara, Live, el micrófono, mi voz o el chat. También puedo girar la cámara, tomar una foto, abrir la galería, preparar archivos o videos y mostrar el código QR. Las órdenes se reconocen directamente; tus preguntas y las frases citadas no activan acciones.",
    mode: "listening",
    example: "Winter, gira la cámara.",
    details: [
      { icon: "command", title: "Órdenes", description: "Controla Winter con frases naturales." },
      {
        icon: "attachment",
        title: "Adjuntos",
        description: "Imágenes, videos y archivos de texto.",
      },
      { icon: "qr", title: "Código QR", description: "Abre Winter en otro dispositivo." },
    ],
  },
  {
    label: "PRIVACIDAD Y CONTROL",
    title: "Tú tienes el control.",
    subtitle: "El micrófono, la cámara y la pantalla requieren siempre tu permiso.",
    narration:
      "Nada de esto se activa sin tu autorización. Puedes pausar el micrófono, cerrar la cámara o dejar de compartir tu pantalla cuando quieras. Live no graba video ni audio: solamente toma una imagen al momento de preguntar. Tus permisos siempre están en tus manos.",
    mode: "idle",
    details: [
      { icon: "shield", title: "Permisos", description: "El navegador te pide autorización." },
      { icon: "voice", title: "Micrófono", description: "Actívalo o detenlo al momento." },
      { icon: "screen", title: "Visión", description: "Cierra cámara o pantalla cuando quieras." },
    ],
  },
  {
    label: "EMPECEMOS",
    title: "Un toque. Y aquí estoy.",
    subtitle: "No necesitas aprender nada más para comenzar.",
    narration:
      "Toca mi cuerpo una vez para llamarme y dos veces para colgar. Si prefieres escribir, abre el chat. Desde allí también puedes adjuntar imágenes, videos o archivos. Estoy lista para escucharte. ¿Empezamos?",
    mode: "listening",
    details: [
      { icon: "touch", title: "Un toque", description: "Llámame tocando mi cuerpo." },
      { icon: "phone", title: "Dos toques", description: "Finaliza la llamada cuando quieras." },
      { icon: "chat", title: "Chat", description: "Escríbeme o muéstrame algo." },
    ],
  },
];
