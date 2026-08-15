import { dimensiones } from "@/lib/dimensiones";

/**
 * Radar de diagnóstico: un guiño a la "radiografía" del texto.
 * Rejilla octagonal (una arista por dimensión), barrido emerald que gira
 * y las ocho dimensiones como puntos que laten. SVG puro, animado con CSS.
 */

const C = 180; // centro
const RINGS = [58, 104, 150];
const N = dimensiones.length; // 8

function punto(r: number, i: number): [number, number] {
  const a = ((-90 + i * (360 / N)) * Math.PI) / 180;
  return [C + r * Math.cos(a), C + r * Math.sin(a)];
}

function octagono(r: number): string {
  return Array.from({ length: N }, (_, i) => punto(r, i).join(",")).join(" ");
}

export function RadarDiagnostico({
  className,
  tone = "light",
}: {
  className?: string;
  /** "light" = sobre fondo claro (líneas navy); "dark" = sobre navy (líneas claras). */
  tone?: "light" | "dark";
}) {
  const dark = tone === "dark";
  const grid = dark ? "var(--color-ondark)" : "var(--color-navy-900)";
  const ringOpacity = dark ? "0.2" : "0.16";
  const axisOpacity = dark ? "0.14" : "0.11";
  const baseDot = dark ? "var(--color-ondark)" : "var(--color-navy-700)";
  // El rastro del barrido: emerald sobre navy, azul vivo sobre fondo claro.
  const sweepTrail = dark ? "var(--color-emerald-500)" : "#2563eb";

  return (
    <div className={className}>
      <div className="relative mx-auto aspect-square w-full max-w-[400px]">
        {!dark && (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(circle at 50% 45%, rgba(37,99,235,0.14), rgba(34,185,138,0.07) 46%, transparent 70%)",
            }}
          />
        )}
        <svg
          viewBox="0 0 360 360"
          className="relative h-full w-full"
          aria-hidden
        >
          <defs>
            <linearGradient
              id="dg-sweep"
              gradientUnits="userSpaceOnUse"
              x1="180"
              y1="35"
              x2="66"
              y2="98"
            >
              <stop offset="0%" stopColor={sweepTrail} stopOpacity="0.5" />
              <stop offset="100%" stopColor={sweepTrail} stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Rejilla */}
          {RINGS.map((r, idx) => (
            <polygon
              key={r}
              className="dg-radar-ring"
              style={
                {
                  "--dash": "620",
                  animationDelay: `${idx * 0.12}s`,
                } as React.CSSProperties
              }
              points={octagono(r)}
              fill="none"
              stroke={grid}
              strokeOpacity={ringOpacity}
              strokeWidth="1"
            />
          ))}

          {/* Ejes */}
          {Array.from({ length: N }, (_, i) => {
            const [x, y] = punto(150, i);
            return (
              <line
                key={i}
                x1={C}
                y1={C}
                x2={x}
                y2={y}
                stroke={grid}
                strokeOpacity={axisOpacity}
                strokeWidth="1"
              />
            );
          })}

          {/* Relleno de acento */}
          <polygon
            points={octagono(104)}
            fill="var(--color-emerald-500)"
            fillOpacity="0.05"
          />

          {/* Barrido giratorio */}
          <g className="dg-radar-sweep">
            <path
              d="M180,180 L66,98 A150,150 0 0 1 180,30 Z"
              fill="url(#dg-sweep)"
            />
            <line
              x1={C}
              y1={C}
              x2={C}
              y2={30}
              stroke="var(--color-emerald-500)"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </g>

          {/* Centro */}
          <circle
            cx={C}
            cy={C}
            r="11"
            fill="var(--color-emerald-500)"
            fillOpacity="0.12"
          />
          <circle cx={C} cy={C} r="4.5" fill="var(--color-emerald-600)" />

          {/* Dimensiones */}
          {Array.from({ length: N }, (_, i) => {
            const [x, y] = punto(150, i);
            const acento = i % 3 === 0;
            return (
              <circle
                key={i}
                className="dg-radar-dot"
                style={{ animationDelay: `${i * 0.35}s` }}
                cx={x}
                cy={y}
                r="5"
                fill={acento ? "var(--color-emerald-400)" : baseDot}
              />
            );
          })}
        </svg>
      </div>
    </div>
  );
}
