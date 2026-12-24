import { useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { IuOrb } from "@/components/iu-orb/IuOrb";
import { IuChat } from "@/components/iu-chat/IuChat";
import type { OrbMode } from "@/components/iu-orb/orb-scene";
import { WinterIntro } from "@/components/iu-intro/WinterIntro";
import { WinterSetup, type WinterPreferences } from "@/components/iu-intro/WinterSetup";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Winter" },
      { name: "description", content: "Winter — tu compañera de luz que te escucha y te responde en voz alta." },
      { property: "og:title", content: "Winter" },
      { property: "og:description", content: "Winter — tu compañera de luz que te escucha y te responde en voz alta." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const MIN_CHAT = 230;

function Index() {
  const [mode, setMode] = useState<OrbMode>("idle");
  const [open, setOpen] = useState(false);
  const [chatH, setChatH] = useState(235);
  const [vh, setVh] = useState(800);
  const [inCall, setInCall] = useState(false);
  const [phase, setPhase] = useState<"intro" | "setup" | "app">("intro");
  const [preferences, setPreferences] = useState<WinterPreferences>({ entry: "chat", voice: true, language: "es" });
  const levelRef = useRef<number | null>(null);
  const tapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // One tap on the core starts a call; a double tap hangs up.
  const tapCore = () => {
    if (tapTimer.current) {
      clearTimeout(tapTimer.current);
      tapTimer.current = null;
      setInCall(false);
      return;
    }
    tapTimer.current = setTimeout(() => {
      tapTimer.current = null;
      setInCall(true);
    }, 300);
  };

  useEffect(() => {
    const on = () => setVh(window.innerHeight);
    on();
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);

  const enterWinter = (settings: WinterPreferences) => {
    setPreferences(settings);
    setOpen(settings.entry === "chat");
    setInCall(settings.entry === "call");
    setPhase("app");
  };

  // The chat may grow to about half the screen; the orb rises and shrinks to stay whole above it.
  const maxChat = Math.max(MIN_CHAT + 40, Math.round(vh * 0.52));
  const h = Math.min(chatH, maxChat);
  const covered = open ? h + 68 : 0;
  const free = vh - covered;
  const shift = covered / 2;
  const scale = open ? Math.min(1, Math.max(0.5, free / (vh * 0.62))) : 1;

  return (
    <main data-mode={mode} data-introduction={phase !== "app" ? "on" : "off"} className="iu-tint relative h-dvh w-full overflow-hidden bg-background">
      <h1 className="sr-only">Winter</h1>
      {phase === "app" && !open && <a href="/descargas" className="absolute bottom-5 left-5 z-20 rounded-full border border-(--tint)/25 px-4 py-2 text-xs text-foreground/70">Descargas</a>}
      <div
        className={`winter-orb-stage absolute inset-0 transition-transform duration-500 ease-out ${phase === "setup" ? "winter-setup-orb" : ""}`}
        style={phase === "setup" ? undefined : { transform: phase === "intro" ? "translateY(-24%) scale(0.78)" : `translateY(${-shift}px) scale(${scale})` }}
      >
        <IuOrb mode={mode} levelRef={levelRef} />
        {phase === "app" && <button
          type="button"
          aria-label={inCall ? "Toca dos veces para colgar" : "Toca para llamar a Winter"}
          aria-pressed={inCall}
          onClick={tapCore}
          className="absolute top-1/2 left-1/2 z-10 size-[34vmin] -translate-x-1/2 -translate-y-1/2 rounded-full outline-hidden [-webkit-tap-highlight-color:transparent]"
        />}
      </div>
      {phase === "intro" && <WinterIntro onFinish={() => setPhase("setup")} onMode={setMode} levelRef={levelRef} />}
      {phase === "setup" && <WinterSetup onFinish={enterWinter} onBack={() => setPhase("intro")} />}
      {phase === "app" && <IuChat
        initialVoice={preferences.voice}
        language={preferences.language}
        open={open}
        onOpenChange={setOpen}
        onMode={setMode}
        height={h}
        onHeight={setChatH}
        maxHeight={maxChat}
        minHeight={MIN_CHAT}
        inCall={inCall}
        onCallEnd={() => setInCall(false)}
        levelRef={levelRef}
      />}
    </main>
  );
}
