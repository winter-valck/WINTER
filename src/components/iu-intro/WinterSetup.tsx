import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Camera, Check, FileImage, MessageCircle, Mic, MonitorUp, Radio, Volume2 } from "lucide-react";
import "./setup.css";
import { WINTER_LANGUAGES, type WinterLanguage } from "./language";

export type WinterEntry = "chat" | "call" | "explore";
export type WinterPreferences = { entry: WinterEntry; voice: boolean; language: WinterLanguage };

type Capabilities = { microphone: boolean; camera: boolean; screen: boolean; speech: boolean };

export function browserCapabilities(): Capabilities {
  const media = typeof navigator === "undefined" ? undefined : navigator.mediaDevices;
  const speechWindow = typeof window === "undefined" ? undefined : window as Window & {
    SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown;
  };
  return {
    microphone: !!media?.getUserMedia && !!(speechWindow?.SpeechRecognition || speechWindow?.webkitSpeechRecognition),
    camera: !!media?.getUserMedia,
    screen: !!media?.getDisplayMedia,
    speech: typeof window !== "undefined" && ("speechSynthesis" in window || typeof Audio !== "undefined"),
  };
}

const choices = [
  { id: "chat" as const, title: "Abrir el chat", description: "Escribe y comparte imágenes o archivos.", icon: MessageCircle },
  { id: "call" as const, title: "Conversar por voz", description: "Inicia una llamada con el micrófono.", icon: Mic },
  { id: "explore" as const, title: "Explorar a Winter", description: "Entra al cuerpo principal y decide después.", icon: Radio },
];

export function WinterSetup({ onFinish, onBack }: {
  onFinish: (preferences: WinterPreferences) => void;
  onBack: () => void;
}) {
  const [step, setStep] = useState(0);
  const [entry, setEntry] = useState<WinterEntry>("chat");
  const [voice, setVoice] = useState(true);
  const [language, setLanguage] = useState<WinterLanguage>("es");
  const [capabilities, setCapabilities] = useState<Capabilities | null>(null);
  useEffect(() => { setCapabilities(browserCapabilities()); }, []);
  const available = (key: keyof Capabilities) => capabilities?.[key] ?? false;
  const features = [
    { key: "microphone" as const, title: "Micrófono", icon: Mic, description: "El navegador pedirá permiso al iniciar la voz." },
    { key: "camera" as const, title: "Cámara y Live", icon: Camera, description: "Se activa cuando eliges mostrar una imagen." },
    { key: "screen" as const, title: "Pantalla", icon: MonitorUp, description: "Tú eliges qué ventana compartir." },
    { key: "speech" as const, title: "Voz de Winter", icon: Volume2, description: "Puedes elegir si escuchas las respuestas." },
  ];
  return (
    <section className="winter-setup" aria-label="Preparar Winter">
      <div className="winter-setup-panel">
        <div className="winter-setup-heading">
          <span>WINTER · CONFIGURACIÓN</span>
          <small>Paso {step + 1} de 3</small>
        </div>
        <div className="winter-setup-progress" aria-label={`Paso ${step + 1} de 3`}>
          {[0, 1, 2].map((n) => <i key={n} data-active={n <= step} />)}
        </div>
        <div className="winter-setup-content" key={step}>
          {step === 0 && <>
            <h2>¿Cómo quieres empezar?</h2>
            <p>Elige cómo entrar a Winter. Puedes cambiar de modo después.</p>
            <label className="winter-setup-language">
              Idioma de respuestas
              <select value={language} onChange={(e) => setLanguage(e.target.value as WinterLanguage)}>
                {Object.entries(WINTER_LANGUAGES).map(([key, value]) => <option key={key} value={key}>{value.label}</option>)}
              </select>
            </label>
            <div className="winter-setup-options">
              {choices.map(({ id, title, description, icon: Icon }) => (
                <button key={id} type="button" className="winter-setup-option" aria-pressed={entry === id}
                  disabled={id === "call" && !!capabilities && !available("microphone")}
                  onClick={() => setEntry(id)}>
                  <Icon aria-hidden="true" />
                  <span><strong>{title}</strong><small>{id === "call" && capabilities && !available("microphone") ? "La voz no está disponible en este navegador." : description}</small></span>
                  {entry === id && <Check className="winter-setup-check" aria-hidden="true" />}
                </button>
              ))}
            </div>
          </>}
          {step === 1 && <>
            <h2>Tu espacio de trabajo</h2>
            <p>Estas opciones dependen de tu navegador. Los permisos se solicitan cuando usas cada función.</p>
            <div className="winter-setup-options">
              {features.map(({ key, title, icon: Icon, description }) => (
                <div key={key} className="winter-setup-option">
                  <Icon aria-hidden="true" />
                  <span><strong>{title}</strong><small>{description}</small></span>
                  <small className="winter-setup-status">{!capabilities ? "Comprobando" : available(key) ? "Disponible" : "No disponible"}</small>
                </div>
              ))}
              <div className="winter-setup-option">
                <FileImage aria-hidden="true" />
                <span><strong>Fotos y archivos</strong><small>Selecciona los archivos que quieras adjuntar en el chat.</small></span>
              </div>
            </div>
            <label className="winter-setup-toggle">
              <input type="checkbox" checked={voice} disabled={!!capabilities && !available("speech")} onChange={(e) => setVoice(e.target.checked)} />
              Leer las respuestas en voz alta
            </label>
          </>}
          {step === 2 && <>
            <div className="winter-setup-ready"><Check aria-hidden="true" /></div>
            <h2>Todo listo.</h2>
            <p>Winter está preparado para abrir {entry === "chat" ? "el chat" : entry === "call" ? "una conversación por voz" : "su espacio principal"}.</p>
            <div className="winter-setup-option">
              <Volume2 aria-hidden="true" />
              <span><strong>Lectura en voz alta</strong><small>{voice && available("speech") ? "Activada" : "Desactivada"}</small></span>
            </div>
          </>}
        </div>
        <footer className="winter-setup-footer">
          <button type="button" onClick={() => step === 0 ? onBack() : setStep(step - 1)}><ArrowLeft size={17} /> Atrás</button>
          <button type="button" className="winter-setup-next" onClick={() => step < 2 ? setStep(step + 1) : onFinish({ entry, voice: voice && available("speech"), language })}>
            {step === 2 ? "Empezamos" : "Continuar"} <ArrowRight size={17} />
          </button>
        </footer>
      </div>
    </section>
  );
}
