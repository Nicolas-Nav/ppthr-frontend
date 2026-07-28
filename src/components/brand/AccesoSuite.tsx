/**
 * Diagrama de acceso para login: un hub central (tu acceso) conectado a los
 * 3 espacios reales de la suite — Marco Estratégico, Informes y Plan de
 * Acción — tal como los describe el propio panel de bienvenida. No es el
 * radar del diagnóstico (ese es un instrumento de 8 ejes para evaluar);
 * esto es un mapa de acceso de 3 nodos, con otro significado.
 */

const C = 150; // centro
const R = 108; // radio de la órbita de los satélites

// -90° arriba, 30° abajo-derecha, 150° abajo-izquierda: triángulo equilibrado.
const ANGULOS = [-90, 30, 150];

function punto(angDeg: number): [number, number] {
  const a = (angDeg * Math.PI) / 180;
  return [C + R * Math.cos(a), C + R * Math.sin(a)];
}

const SATELITES = [
  {
    nombre: "Marco Estratégico",
    icono: (
      <>
        <circle cx="12" cy="12" r="7" />
        <circle cx="12" cy="12" r="3" />
      </>
    ),
  },
  {
    nombre: "Informes",
    icono: (
      <>
        <path d="M7 3.5h7l3 3V20a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4.5a1 1 0 0 1 1-1Z" />
        <path d="M14 3.5V7h3M8.5 12h7M8.5 15.5h7" />
      </>
    ),
  },
  {
    nombre: "Plan de Acción",
    icono: (
      <>
        <path d="M5 6.5h2m-2 5.5h2m-2 5.5h2" />
        <path d="m8.5 6.5 1.2 1.2L11.5 5.5" />
        <path d="M13.5 6.5H19M13.5 12H19M13.5 17.5H19" />
      </>
    ),
  },
];

export function AccesoSuite({
  className,
  tone = "dark",
}: {
  className?: string;
  tone?: "light" | "dark";
}) {
  const dark = tone === "dark";
  const linea = dark ? "var(--color-emerald-400)" : "var(--color-navy-700)";
  const satBg = dark ? "rgba(255,255,255,0.06)" : "var(--color-paper-2)";
  const satBorder = dark
    ? "rgba(97,211,174,0.35)"
    : "var(--color-emerald-300)";
  const iconColor = dark ? "var(--color-emerald-300)" : "var(--color-emerald-600)";

  return (
    <div className={className}>
      <div className="relative mx-auto aspect-square w-full max-w-[260px]">
        <svg viewBox="0 0 300 300" className="h-full w-full" aria-hidden>
          {/* Conectores: corriente continua fluyendo del hub a cada nodo */}
          {ANGULOS.map((ang, i) => {
            const [x, y] = punto(ang);
            return (
              <line
                key={i}
                className="dg-flow"
                style={{ animationDelay: `${i * 0.25}s` }}
                x1={C}
                y1={C}
                x2={x}
                y2={y}
                stroke={linea}
                strokeOpacity={dark ? 0.45 : 0.35}
                strokeWidth="1.5"
                strokeDasharray="5 7"
              />
            );
          })}

          {/* Halo del hub */}
          <circle
            cx={C}
            cy={C}
            r="46"
            fill="var(--color-emerald-500)"
            fillOpacity="0.1"
          />

          {/* Pulso expansivo continuo (tipo sonar): el acceso está "vivo" */}
          <circle
            className="dg-ping-ring"
            cx={C}
            cy={C}
            r="30"
            fill="none"
            stroke="var(--color-emerald-400)"
            strokeWidth="1.5"
          />

          {/* Hub central: acceso, candado abierto */}
          <circle
            cx={C}
            cy={C}
            r="30"
            fill={dark ? "var(--color-navy-800)" : "white"}
            stroke="var(--color-emerald-400)"
            strokeWidth="1.5"
          />
          <g
            stroke={iconColor}
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
            transform={`translate(${C - 11}, ${C - 12})`}
          >
            {/* grillete abierto */}
            <path d="M6 9V6.5a5.5 5.5 0 0 1 10.5-2.3" />
            <rect x="3" y="9" width="16" height="12" rx="2.5" />
            <circle cx="11" cy="14.5" r="1.4" fill={iconColor} stroke="none" />
            <path d="M11 16v2" />
          </g>

          {/* Satélites: los 3 espacios reales de la suite */}
          {ANGULOS.map((ang, i) => {
            const [x, y] = punto(ang);
            const sat = SATELITES[i];
            return (
              <g
                key={i}
                className="dg-pop"
                style={{ animationDelay: `${0.35 + i * 0.12}s` }}
              >
                <circle
                  cx={x}
                  cy={y}
                  r="26"
                  fill={satBg}
                  stroke={satBorder}
                  strokeWidth="1.3"
                />
                <g
                  className="dg-radar-pulse"
                  style={{ animationDelay: `${i * 0.5}s` }}
                  stroke={iconColor}
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                  transform={`translate(${x - 12}, ${y - 12})`}
                >
                  {sat.icono}
                </g>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
