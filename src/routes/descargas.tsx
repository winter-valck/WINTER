import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import {
  ArrowDown, ArrowRight, AudioLines, Bot, Check, ChevronDown, Clipboard, Download,
  Eye, FileText, Globe2, MessageCircle, Monitor, ShieldCheck, Smartphone, Sparkles, Waves, X,
} from "lucide-react";
import { WinterArtwork, WinterMark } from "@/components/iu-downloads/WinterArtwork";
import "./winter-downloads.css";

export const Route = createFileRoute("/descargas")({
  head: () => ({ meta: [
    { title: "Descargas | Winter" },
    { name: "description", content: "Conoce Winter y obtén la versión para Windows o instálala en Android." },
  ] }),
  component: DownloadsPage,
});

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

const features = [
  { icon: AudioLines, title: "Conversación por voz", text: "Habla con Winter y escucha sus respuestas mientras llegan." },
  { icon: MessageCircle, title: "Chat natural", text: "Escribe, busca mensajes y continúa una conversación con contexto." },
  { icon: Eye, title: "Visión compartida", text: "Muéstrale una foto, la cámara o una captura de pantalla." },
  { icon: FileText, title: "Tus documentos", text: "Adjunta archivos de texto, imágenes y videos para analizarlos." },
  { icon: Globe2, title: "Idiomas", text: "Elige español, inglés o hindi para las respuestas." },
  { icon: Waves, title: "Cuerpo de luz", text: "Una interfaz que cambia al escuchar, pensar y responder." },
];

const questions = [
  { q: "¿Qué incluye la descarga de Windows?", a: "Un paquete portátil x64 con Winter y su entorno de ejecución. Extrae el ZIP y abre Iniciar Winter.cmd. La conversación con IA necesita un servidor de modelo configurado." },
  { q: "¿Cómo instalo Winter en Android?", a: "Abre esta página desde Chrome en Android y elige Instalar en Android. Si el navegador no muestra el aviso, usa su menú y selecciona Instalar aplicación o Añadir a pantalla de inicio. La instalación web requiere HTTPS." },
  { q: "¿Funciona sin internet?", a: "La interfaz instalada puede abrir una página informativa sin conexión. Las respuestas de IA y otras funciones que usan el servidor necesitan conexión al servidor de Winter." },
  { q: "¿Puedo compartir Winter?", a: "Sí. Usa Copiar enlace para compartir la dirección de esta página. Si estás usando una dirección local, solo funcionará en el mismo equipo." },
];

function DownloadsPage() {
  const [windows, setWindows] = useState<"loading" | "ready" | "missing">("loading");
  const [installOpen, setInstallOpen] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [copied, setCopied] = useState(false);
  const installEvent = useRef<InstallEvent | null>(null);
  useEffect(() => {
    let active = true;
    void fetch("/api/downloads").then((r) => r.json()).then((data: { windows: unknown }) => {
      if (active) setWindows(data.windows ? "ready" : "missing");
    }).catch(() => { if (active) setWindows("missing"); });
    const capture = (event: Event) => { event.preventDefault(); installEvent.current = event as InstallEvent; };
    const done = () => { installEvent.current = null; setInstalled(true); setInstallOpen(false); };
    window.addEventListener("beforeinstallprompt", capture);
    window.addEventListener("appinstalled", done);
    if ("serviceWorker" in navigator && window.isSecureContext) void navigator.serviceWorker.register("/winter-sw.js").catch(() => {});
    return () => { active = false; window.removeEventListener("beforeinstallprompt", capture); window.removeEventListener("appinstalled", done); };
  }, []);
  const install = async () => {
    const event = installEvent.current;
    if (!event) { setInstallOpen(true); return; }
    try { await event.prompt(); await event.userChoice; } catch { setInstallOpen(true); }
    installEvent.current = null;
  };
  const copyLink = async () => {
    const url = new URL(window.location.href); url.hash = "";
    try { await navigator.clipboard.writeText(url.href); setCopied(true); }
    catch { setInstallOpen(false); window.prompt("Copia el enlace de Winter", url.href); }
  };
  return (
    <main className="winter-downloads">
      <div className="wd-atmosphere" aria-hidden="true" />
      <header className="wd-header">
        <a className="wd-brand" href="/descargas"><WinterMark /><span>Winter<small>ASISTENTE DE LUZ</small></span></a>
        <nav aria-label="Navegación principal">
          <a href="#funciones">Funciones</a><a href="#descargas">Descargas</a><a href="#preguntas">Preguntas</a>
        </nav>
        <a className="wd-open" href="/">Abrir Winter <ArrowRight size={16} /></a>
      </header>
      <section className="wd-hero">
        <div className="wd-hero-copy">
          <div className="wd-kicker"><span className="wd-dot" /> WINTER PARA TU DISPOSITIVO</div>
          <h1>Tu asistente.<br /><em>Tu espacio.</em></h1>
          <p>Una compañera de luz para conversar, comprender imágenes y trabajar con tus archivos. Conoce Winter y elige cómo usarla.</p>
          <div className="wd-actions">
            <a className="wd-primary" href="#descargas"><Download size={19} /> Obtener Winter</a>
            <a className="wd-secondary" href="#funciones">Explorar funciones <ArrowDown size={16} /></a>
          </div>
          <div className="wd-platforms"><span><Monitor size={15} /> Windows</span><span><Smartphone size={15} /> Android</span></div>
        </div>
        <div className="wd-hero-art"><WinterArtwork /><span className="wd-art-label"><Sparkles size={13} /> CUERPO DE WINTER</span></div>
      </section>
      <section id="funciones" className="wd-section">
        <div className="wd-section-heading"><div className="wd-kicker">01 · CAPACIDADES</div><h2>Todo comienza con una conversación.</h2><p>Herramientas integradas en una interfaz que se adapta a ti.</p></div>
        <div className="wd-feature-grid">
          {features.map(({ icon: Icon, title, text }) => <article className="wd-feature" key={title}>
            <span className="wd-icon"><Icon size={22} strokeWidth={1.6} /></span><h3>{title}</h3><p>{text}</p>
          </article>)}
        </div>
      </section>
      <section id="descargas" className="wd-section">
        <div className="wd-section-heading"><div className="wd-kicker">02 · DESCARGAS</div><h2>Elige tu dispositivo.</h2><p>Winter está disponible para Windows y como aplicación web instalable en Android.</p></div>
        <div className="wd-download-grid">
          <article className="wd-download-card">
            <div className="wd-card-top"><span className="wd-icon"><Monitor size={24} /></span><span className="wd-badge">PORTÁTIL · x64</span></div>
            <h3>Windows</h3><p>Paquete ZIP para PC. Extrae el contenido y ejecuta Iniciar Winter.cmd.</p>
            {windows === "ready" ? <a className="wd-primary" href="/api/downloads/windows"><Download size={18} /> Descargar para Windows</a>
              : <button className="wd-primary" disabled>{windows === "loading" ? "Comprobando descarga…" : "Descarga no disponible"}</button>}
          </article>
          <article className="wd-download-card">
            <div className="wd-card-top"><span className="wd-icon"><Smartphone size={24} /></span><span className="wd-badge">APP WEB</span></div>
            <h3>Android</h3><p>Instala Winter desde el navegador y ábrela desde tu pantalla de inicio.</p>
            <button className="wd-primary" onClick={() => void install()}><Download size={18} /> {installed ? "Instalada" : "Instalar en Android"}</button>
          </article>
        </div>
        <button className="wd-share" onClick={() => void copyLink()}>{copied ? <Check size={16} /> : <Clipboard size={16} />}{copied ? "Enlace copiado" : "Copiar enlace para compartir"}</button>
      </section>
      <section id="preguntas" className="wd-section wd-faq">
        <div className="wd-section-heading"><div className="wd-kicker">03 · AYUDA</div><h2>Preguntas frecuentes.</h2></div>
        {questions.map(({ q, a }) => <details key={q}><summary>{q}<ChevronDown size={18} /></summary><p>{a}</p></details>)}
      </section>
      <footer className="wd-footer"><a className="wd-brand" href="/descargas"><WinterMark size={28} /><span>Winter</span></a><span><ShieldCheck size={15} /> Cámara y micrófono bajo tu control</span><a href="/">Abrir Winter <ArrowRight size={15} /></a></footer>
      {installOpen && <div className="wd-modal-backdrop" onClick={() => setInstallOpen(false)}>
        <div className="wd-modal" role="dialog" aria-modal="true" aria-labelledby="wd-install-title" onClick={(e) => e.stopPropagation()}>
          <button className="wd-close" aria-label="Cerrar" onClick={() => setInstallOpen(false)}><X size={20} /></button>
          <span className="wd-icon"><Smartphone size={24} /></span>
          <h2 id="wd-install-title">Instalar en Android</h2>
          <ol><li>Abre esta página en Chrome desde tu teléfono.</li><li>Abre el menú de Chrome y elige «Instalar aplicación» o «Añadir a pantalla de inicio».</li><li>Confirma la instalación y abre Winter desde su icono.</li></ol>
          <p>La instalación requiere una dirección HTTPS accesible desde tu teléfono.</p>
          <button className="wd-primary" onClick={() => setInstallOpen(false)}><Check size={17} /> Entendido</button>
        </div>
      </div>}
    </main>
  );
}
