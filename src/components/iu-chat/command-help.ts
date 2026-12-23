import type { WinterCommand } from "./commands";

export const COMMAND_HELP: { title: string; phrases: { text: string; command: WinterCommand }[] }[] = [
  { title: "Cámara y Live", phrases: [
    { text: "Winter, enciende la cámara", command: "camera-on" },
    { text: "Winter, apaga la cámara", command: "camera-off" },
    { text: "Winter, gira la cámara", command: "camera-flip" },
    { text: "Winter, toma una foto", command: "capture" },
    { text: "Winter, enciende Live", command: "live-on" },
    { text: "Winter, apaga Live", command: "live-off" },
    { text: "Winter, comparte mi pantalla", command: "screen-on" },
    { text: "Winter, apaga pantalla", command: "screen-off" },
  ] },
  { title: "Voz y conversación", phrases: [
    { text: "Winter, activa la voz", command: "voice-on" },
    { text: "Winter, apaga la voz", command: "voice-off" },
    { text: "Winter, activa el micrófono", command: "mic-on" },
    { text: "Winter, apaga el micrófono", command: "mic-off" },
    { text: "Winter, abre el chat", command: "chat-on" },
    { text: "Winter, cierra el chat", command: "chat-off" },
    { text: "Winter, cuelga", command: "call-off" },
  ] },
  { title: "Archivos y QR", phrases: [
    { text: "Winter, abre la galería", command: "gallery" },
    { text: "Winter, adjunta un archivo", command: "files" },
    { text: "Winter, abre video", command: "video" },
    { text: "Winter, muestra el código QR", command: "qr-on" },
    { text: "Winter, cierra QR", command: "qr-off" },
  ] },
];

export const COMMAND_HELP_TEXT = "Puedes decirme estas órdenes, o escribirlas en el chat. " +
  COMMAND_HELP.map((group) => `${group.title}. ${group.phrases.map((phrase) => phrase.text + ".").join(" ")}`).join(" ") +
  " La cámara, el micrófono y la pantalla necesitan tu permiso. Para adjuntar archivos tienes que seleccionarlos tú. Las preguntas o frases citadas no ejecutan acciones.";

export const asksForCommands = (text: string) => /^(?:winter[,\s]+)?(?:[¿¡]?\s*)?(?:cu[aá]les son tus comandos|qu[eé] comandos tienes|mu[eé]strame (?:tus|los) comandos|dime (?:tus|los) comandos|ayuda (?:con |de )?comandos|comandos)[?.!\s]*$/i.test(text.trim());
