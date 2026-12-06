/**
 * Grafis jaringan heksagon terinspirasi struktur logo HMIF (heksagon + simpul + penghubung).
 * SVG murni + animasi CSS: garis tergambar, simpul berdenyut, grup melayang pelan.
 * Dekoratif (aria-hidden). Simpul berbentuk heksagon kecil, bukan titik bulat.
 */

type Pt = [number, number];

function hexPath([cx, cy]: Pt, r: number) {
  const pts = Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i - Math.PI / 2;
    return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
  });
  return `M${pts.join("L")}Z`;
}

const CENTER: Pt = [260, 260];
const RING = Array.from({ length: 6 }, (_, i) => {
  const a = (Math.PI / 3) * i - Math.PI / 2;
  return [CENTER[0] + 130 * Math.cos(a), CENTER[1] + 130 * Math.sin(a)] as Pt;
});
const OUTER: { at: Pt; from: number; tone: "cyan" | "teal" }[] = [
  { at: [120, 70], from: 5, tone: "cyan" },
  { at: [430, 95], from: 1, tone: "teal" },
  { at: [480, 300], from: 2, tone: "cyan" },
  { at: [380, 470], from: 3, tone: "teal" },
  { at: [95, 430], from: 4, tone: "cyan" },
  { at: [40, 230], from: 5, tone: "teal" },
];

export function HexNetwork({ className = "" }: { className?: string }) {
  const ringPath = RING.map((p, i) => `${i === 0 ? "M" : "L"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join("") + "Z";

  return (
    <svg viewBox="0 0 520 520" aria-hidden="true" className={className} fill="none">
      <g className="animate-float">
        <g className="origin-center animate-spin-slow" style={{ transformOrigin: "260px 260px" }}>
          <path d={hexPath(CENTER, 228)} stroke="var(--border)" strokeWidth="1.5" strokeDasharray="4 10" />
        </g>

        <path
          d={ringPath}
          className="net-line"
          pathLength={1}
          stroke="var(--foreground)"
          strokeOpacity="0.85"
          strokeWidth="14"
          strokeLinejoin="round"
        />

        {RING.map((p, i) => (
          <line
            key={`spoke-${i}`}
            x1={CENTER[0]}
            y1={CENTER[1]}
            x2={p[0]}
            y2={p[1]}
            className="net-line"
            pathLength={1}
            style={{ animationDelay: `${200 + i * 80}ms` }}
            stroke="var(--foreground)"
            strokeOpacity="0.18"
            strokeWidth="3"
          />
        ))}

        {OUTER.map((o, i) => {
          const from = RING[o.from];
          return (
            <line
              key={`edge-${i}`}
              x1={from[0]}
              y1={from[1]}
              x2={o.at[0]}
              y2={o.at[1]}
              className="net-line"
              pathLength={1}
              style={{ animationDelay: `${500 + i * 90}ms` }}
              stroke="var(--foreground)"
              strokeOpacity="0.85"
              strokeWidth="12"
              strokeLinecap="round"
            />
          );
        })}

        {RING.map((p, i) => (
          <path key={`ring-node-${i}`} d={hexPath(p, 15)} fill="var(--foreground)" />
        ))}

        {OUTER.map((o, i) => (
          <path
            key={`node-${i}`}
            d={hexPath(o.at, 34)}
            className="net-node"
            style={{ animationDelay: `${i * 0.6}s` }}
            fill={o.tone === "cyan" ? "var(--accent-cyan)" : "var(--accent-teal)"}
          />
        ))}

        <path d={hexPath(CENTER, 52)} fill="var(--primary)" />
        <path d={hexPath(CENTER, 22)} fill="var(--accent-cyan)" className="net-node" />
      </g>
    </svg>
  );
}
