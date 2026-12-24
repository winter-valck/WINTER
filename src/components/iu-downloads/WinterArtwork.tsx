export function WinterMark({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <defs>
        <radialGradient id="winter-mark-fill" cx=".32" cy=".22" r=".85">
          <stop stopColor="#f5f4ff" /><stop offset=".34" stopColor="#a8a6ff" />
          <stop offset=".72" stopColor="#596de2" /><stop offset="1" stopColor="#172650" />
        </radialGradient>
      </defs>
      <circle cx="24" cy="24" r="18" fill="url(#winter-mark-fill)" />
      <ellipse cx="24" cy="24" rx="22" ry="7" transform="rotate(-29 24 24)" stroke="#c6faff" strokeWidth="1.4" />
      <path d="M12 18c7 5 17 5 24 0M9 24c9 5 21 5 30 0M13 31c7 4 16 4 23-1" stroke="#e1e5ff" strokeOpacity=".48" />
    </svg>
  );
}

function spherePoint(lat: number, lon: number) {
  const x = Math.cos(lat) * Math.cos(lon);
  const y = Math.sin(lat);
  const z = Math.cos(lat) * Math.sin(lon);
  const tilt = .38;
  return { x: 250 + 137 * x, y: 242 - 137 * (y * Math.cos(tilt) - z * Math.sin(tilt)), z: y * Math.sin(tilt) + z * Math.cos(tilt) };
}

function curve(points: ReturnType<typeof spherePoint>[]) {
  return points.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
}

export function WinterArtwork() {
  const parallels = Array.from({ length: 13 }, (_, i) => (i - 6) * Math.PI / 15);
  const meridians = Array.from({ length: 18 }, (_, i) => i * Math.PI / 9);
  return (
    <svg className="winter-artwork" viewBox="0 0 500 480" role="img" aria-label="Cuerpo de luz de Winter">
      <defs>
        <radialGradient id="winter-halo">
          <stop offset=".35" stopColor="#777dff" stopOpacity=".34" /><stop offset=".65" stopColor="#656aff" stopOpacity=".15" /><stop offset="1" stopColor="#5266ff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="winter-sphere" cx=".31" cy=".22" r=".89">
          <stop stopColor="#fffaff" /><stop offset=".15" stopColor="#c6c7ff" />
          <stop offset=".37" stopColor="#888aff" /><stop offset=".63" stopColor="#444fc3" />
          <stop offset=".85" stopColor="#1c3377" /><stop offset="1" stopColor="#0a183e" />
        </radialGradient>
        <linearGradient id="winter-orbit" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#7ef8f3" stopOpacity=".2" /><stop offset=".45" stopColor="#cbfaff" />
          <stop offset="1" stopColor="#8284ff" stopOpacity=".15" />
        </linearGradient>
        <clipPath id="winter-sphere-clip"><circle cx="250" cy="242" r="137" /></clipPath>
      </defs>
      <circle cx="250" cy="242" r="235" fill="url(#winter-halo)" />
      <g fill="none" stroke="#a8b6ff" strokeOpacity=".16">
        <circle cx="250" cy="242" r="187" strokeDasharray="2 8" />
        <circle cx="250" cy="242" r="205" strokeOpacity=".08" />
        <ellipse cx="250" cy="242" rx="218" ry="63" transform="rotate(-27 250 242)" />
        <ellipse cx="250" cy="242" rx="193" ry="87" transform="rotate(36 250 242)" />
      </g>
      <circle cx="250" cy="242" r="137" fill="url(#winter-sphere)" />
      <g clipPath="url(#winter-sphere-clip)" fill="none" stroke="#e0e4ff" strokeOpacity=".27" strokeWidth=".8">
        {parallels.map((lat, i) => <path key={`p${i}`} d={curve(Array.from({ length: 65 }, (_, n) => spherePoint(lat, n * Math.PI / 32)))} />)}
        {meridians.map((lon, i) => <path key={`m${i}`} d={curve(Array.from({ length: 41 }, (_, n) => spherePoint(-Math.PI / 2 + n * Math.PI / 40, lon)))} />)}
      </g>
      <ellipse cx="250" cy="242" rx="218" ry="63" transform="rotate(-27 250 242)" fill="none" stroke="url(#winter-orbit)" strokeWidth="2" />
      <g fill="#d6f9ff">
        <circle cx="74" cy="322" r="2.7" /><circle cx="405" cy="141" r="2.2" />
        <circle cx="98" cy="121" r="1.5" /><circle cx="425" cy="310" r="1.7" />
      </g>
    </svg>
  );
}
