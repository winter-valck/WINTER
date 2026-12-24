import { useEffect, useRef, useState } from "react";
import type { OrbMode, OrbScene } from "./orb-scene";

type Props = { mode: OrbMode; levelRef?: { current: number | null } };

/** Winter's body: a living point-cloud orb. Its mood is driven by the parent. */
export function IuOrb({ mode, levelRef }: Props) {
  const mountRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<OrbScene | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let dispose = () => {};
    void import("./orb-scene").then(({ createOrbScene }) => {
      const mount = mountRef.current;
      if (cancelled || !mount) return;
      const scene = createOrbScene(mount, () => setReady(true));
      sceneRef.current = scene;
      dispose = scene.dispose;
    });
    return () => {
      cancelled = true;
      sceneRef.current = null;
      dispose();
    };
  }, []);

  useEffect(() => {
    if (ready) sceneRef.current?.setMode(mode);
  }, [mode, ready]);

  // Feed the live mic level (when given) so the body pulses with the voice it hears.
  useEffect(() => {
    if (!ready || !levelRef) return;
    let raf = 0; let last: number | null = -1;
    const tick = () => {
      const v = levelRef.current;
      if (v !== last) { sceneRef.current?.setLevel(v); last = v; }
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [ready, levelRef]);

  return (
    <div className="absolute inset-0 overflow-hidden bg-background select-none">
      <div
        ref={mountRef}
        data-scene-ready={ready ? "" : undefined}
        data-mode={mode}
        className={`absolute inset-0 transition-opacity duration-[1600ms] ease-out ${ready ? "opacity-100" : "opacity-0"}`}
      />
      <div className="iu-orb-stage-effects" aria-hidden="true">
        <span className="iu-orb-aura" />
        <span className="iu-orb-beam" />
        <span className="iu-mode-visual iu-mode-listening" />
        <span className="iu-mode-visual iu-mode-thinking" />
        <span className="iu-mode-visual iu-mode-speaking" />
        <span className="iu-orb-landing">
          <i />
          <b />
          <em />
        </span>
        <span className="iu-orb-satellite iu-orb-satellite-one" />
        <span className="iu-orb-satellite iu-orb-satellite-two" />
      </div>
      <div className="iu-orb-dust" aria-hidden="true">
        {Array.from({ length: 12 }, (_, index) => <span key={index} className={index % 4 === 0 ? "iu-orb-star" : "iu-orb-speck"} />)}
      </div>
    </div>
  );
}
