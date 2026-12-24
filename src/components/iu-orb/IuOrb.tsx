import { useEffect, useRef, useState } from "react";
import type { OrbMode, OrbScene } from "./orb-scene";

type Props = { mode: OrbMode; levelRef?: { current: number | null } };

const COSMIC_STARS = Array.from({ length: 128 }, (_, index) => {
  const x = ((index * 73 + 29) % 997) / 10;
  const y = ((index * 139 + 53) % 991) / 10;
  const size = index % 29 === 0 ? 3 : index % 5 === 0 ? 2 : 1;
  const duration = 5.5 + ((index * 7) % 75) / 10;
  const delay = ((index * 13) % 90) / 10;
  const opacity = 0.22 + ((index * 11) % 38) / 100;
  return { x, y, size, duration, delay, opacity };
});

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
      <div className="iu-cosmos" aria-hidden="true">
        {COSMIC_STARS.map((star, index) => (
          <i
            key={index}
            style={{
              left: `${star.x}%`,
              top: `${star.y}%`,
              width: `${star.size}px`,
              opacity: star.opacity,
              animationDuration: `${star.duration}s`,
              animationDelay: `-${star.delay}s`,
            }}
          />
        ))}
      </div>
    </div>
  );
}
