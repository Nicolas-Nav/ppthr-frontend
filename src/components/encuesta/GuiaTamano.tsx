import {
  columnaDeTamano,
  columnasMatriz,
  dotacion,
  funciones,
  funcionesIntro,
  guiaFuente,
  guiaIntro,
  matriz,
  nivelInfo,
  type Nivel,
} from "@/lib/guia";
import { tamanos } from "@/lib/catalogos";

const chipNivel: Record<Nivel, string> = {
  L: "bg-navy-900 text-white",
  E: "bg-emerald-500 text-white",
  R: "bg-amber-400 text-amber-900",
  O: "bg-paper-2 text-copy",
};

const barraNivel: Record<Nivel, string> = {
  L: "bg-navy-900",
  E: "bg-emerald-500",
  R: "bg-amber-400",
  O: "bg-line",
};

const ordenLeyenda: Nivel[] = ["L", "E", "R", "O"];

// Un ícono por función — trazo simple, mismo lenguaje que DimensionIcon.
const iconoFuncion: Record<string, React.ReactNode> = {
  "Contratación y término": (
    <path d="M8 4h8a1 1 0 0 1 1 1v14l-2-1.5L13 19l-2-1.5L9 19l-2-1.5L5 19V5a1 1 0 0 1 1-1h2Zm0 0v0M9 9h6M9 12.5h6M9 16h3" />
  ),
  "Remuneraciones (nómina)": (
    <>
      <rect x="3.5" y="6" width="17" height="12" rx="2" />
      <path d="M3.5 10h17M8 15h2" />
    </>
  ),
  "Previsional y tributario": (
    <>
      <path d="M12 3 4.5 6.5V11c0 4.6 3.1 8.2 7.5 9.5 4.4-1.3 7.5-4.9 7.5-9.5V6.5L12 3Z" />
      <path d="m9 12 2 2 4-4.5" />
    </>
  ),
  "Licencias y asistencia": (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  "Documental y sistemas": (
    <>
      <path d="M6 3.5h8l4 4V20a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4.5a1 1 0 0 1 1-1Z" />
      <path d="M14 3.5V8h4M8.5 13h7M8.5 16.5h7" />
    </>
  ),
  "Beneficios y soporte": (
    <>
      <path d="M12 20.5s-7-4.2-7-9.8A4.2 4.2 0 0 1 12 8a4.2 4.2 0 0 1 7 2.7c0 5.6-7 9.8-7 9.8Z" />
    </>
  ),
};

function Seccion({
  n,
  titulo,
  desc,
  gapContenido = "mt-5",
  children,
}: {
  n: number;
  titulo: string;
  desc?: string;
  /** Espacio entre el subtítulo y el contenido (por defecto "mt-5"). */
  gapContenido?: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <div className="flex items-baseline gap-3">
        <span className="font-display text-2xl font-bold tabular-nums text-emerald-600">
          {String(n).padStart(2, "0")}
        </span>
        <h2 className="font-display text-xl font-bold tracking-tight text-ink">
          {titulo}
        </h2>
      </div>
      {desc && (
        <p className="mt-2 max-w-3xl text-[15px] leading-relaxed text-copy">
          {desc}
        </p>
      )}
      <div className={gapContenido}>{children}</div>
    </section>
  );
}

export function GuiaTamano({
  empresa,
  tamano,
}: {
  empresa: string | null;
  tamano: string | null;
}) {
  const col = columnaDeTamano(tamano); // 0–3 o -1
  const miTier = tamano
    ? ({
        Microempresa: "Micro",
        Pequeña: "Pequeña",
        Mediana: "Mediana",
        Grande: "Grande",
      }[tamano] ?? null)
    : null;
  const rangoMio = tamano
    ? tamanos
        .find((t) => t.valor === tamano)
        ?.rango.replace(" trabajadores", "")
    : null;

  return (
    <div className="space-y-12">
      {/* Hero — panel navy sólido, sin eyebrow/tag. Las 4 barras vuelven,
          pero ahora significan algo: se pintan solo hasta el tamaño de tu
          empresa (como un indicador de nivel), no son pura decoración. */}
      <section className="dg-fade-up flex flex-col gap-6 overflow-hidden rounded-3xl bg-navy-900 p-8 text-ondark lg:flex-row lg:items-center lg:gap-4 lg:p-11">
        <div className="max-w-2xl flex-1">
          <h1 className="font-display text-3xl font-bold leading-[1.1] tracking-tight sm:text-4xl">
            Guía por tamaño de empresa
          </h1>
          <p className="mt-4 text-[15px] leading-relaxed text-ondark-soft">
            {guiaIntro}
          </p>
          <p className="mt-3 text-[12.5px] leading-relaxed text-ondark-soft/75">
            {guiaFuente}
          </p>

          {empresa && miTier && (
            <div className="mt-7 border-t border-white/15 pt-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-emerald-300">
                Tu empresa
              </p>
              <p className="mt-1 font-display text-lg font-bold text-ondark">
                {empresa}
              </p>
              <p className="mt-0.5 text-[13px] text-ondark-soft">
                Tamaño {miTier}
                {rangoMio && ` · ${rangoMio} trabajadores`}
              </p>
            </div>
          )}
        </div>

        {/* Columna propia para las barras: se centran en su espacio, no
            quedan pegadas al borde. */}
        <div className="hidden shrink-0 items-center justify-center lg:flex lg:w-52">
          <svg
            aria-hidden
            className="h-28 w-40"
            viewBox="0 0 160 100"
            fill="none"
          >
            {[
              { x: 4, y: 70, h: 26 },
              { x: 45, y: 52, h: 44 },
              { x: 86, y: 30, h: 66 },
              { x: 127, y: 4, h: 92 },
            ].map((b, i) => {
              const activo = col !== -1 && i <= col;
              return (
                <rect
                  key={i}
                  x={b.x}
                  y={b.y}
                  width={26}
                  height={b.h}
                  rx={3}
                  fill={activo ? "#61d3ae" : "#ffffff"}
                  fillOpacity={activo ? 0.85 : 0.08}
                />
              );
            })}
          </svg>
        </div>
      </section>

      {/* 1 · Dotación — enmarcada como la tabla de abajo. El navy solo marca
          la fila de TU tamaño (no una rampa de color por fila). */}
      <Seccion n={1} titulo="Dotación de RR.HH. recomendada">
        <div className="overflow-hidden rounded-2xl border border-line">
          <div className="hidden grid-cols-[210px_260px_1fr] gap-6 bg-navy-900 px-5 py-3.5 text-ondark sm:grid">
            <p className="text-[11px] font-semibold uppercase tracking-wide">
              Tamaño de empresa
            </p>
            <p className="text-[11px] font-semibold uppercase tracking-wide">
              Dotación de RR.HH. (personas)
            </p>
            <p className="text-[11px] font-semibold uppercase tracking-wide">
              Modelo realista
            </p>
          </div>
          {dotacion.map((fila, i) => {
            const esMia = !!miTier && fila.tamano.startsWith(miTier);
            return (
              <div
                key={fila.tamano}
                className={`grid min-h-[76px] gap-1.5 border-l-4 px-5 py-3.5 sm:grid-cols-[210px_260px_1fr] sm:items-center sm:gap-6 ${
                  i > 0 ? "border-t border-line" : ""
                } ${
                  esMia
                    ? "border-l-navy-900 bg-white"
                    : "border-l-transparent bg-[#eef2f8]"
                }`}
              >
                <p className="flex items-center gap-2 font-display text-[15px] font-bold text-ink">
                  {esMia && (
                    <span
                      aria-hidden
                      className="h-1.5 w-1.5 flex-none rounded-full bg-navy-900"
                    />
                  )}
                  {fila.tamano}
                  {esMia && (
                    <span className="text-[11px] font-semibold text-navy-700">
                      · tu tamaño
                    </span>
                  )}
                </p>
                <p className="font-display text-[16px] font-bold text-emerald-700">
                  {fila.dotacion}
                </p>
                <p className="text-[14.5px] leading-relaxed text-copy">
                  {fila.modelo}
                </p>
              </div>
            );
          })}
        </div>
      </Seccion>

      {/* 2 · Matriz por área */}
      <Seccion
        n={2}
        titulo="Qué se espera de cada área según tu tamaño"
        desc="Cada área pesa distinto según cuántas personas tiene la empresa."
      >
        <div className="overflow-hidden rounded-2xl border border-line">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] border-collapse text-left">
              <thead>
                <tr className="bg-navy-900 text-ondark">
                  <th className="px-5 py-4 text-[12px] font-semibold uppercase tracking-wide">
                    Área
                  </th>
                  {columnasMatriz.map((c, i) => (
                    <th
                      key={c}
                      className={`px-4 py-4 text-center text-[12px] font-semibold uppercase tracking-wide ${
                        i === col ? "bg-emerald-600" : ""
                      }`}
                    >
                      {c}
                      {i === col && (
                        <span className="mt-0.5 block text-[10px] font-medium normal-case tracking-normal text-emerald-100">
                          tu tamaño
                        </span>
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {matriz.map((fila) => (
                  <tr key={fila.area} className="border-t border-line bg-white">
                    <td className="px-5 py-3.5 align-middle text-[13.5px] font-semibold text-ink">
                      {fila.area}
                    </td>
                    {fila.niveles.map((nivel, i) => (
                      <td
                        key={i}
                        className={`px-4 py-3.5 text-center ${
                          i === col ? "bg-emerald-50/70" : ""
                        }`}
                      >
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11.5px] font-semibold ${chipNivel[nivel]}`}
                        >
                          {nivelInfo[nivel].corto}
                        </span>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Leyenda — tarjetas, ahora después de la tabla */}
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {ordenLeyenda.map((nivel) => (
            <div
              key={nivel}
              className="rounded-2xl border border-line bg-white p-4"
            >
              <span
                className={`block h-1 w-8 rounded-full ${barraNivel[nivel]}`}
              />
              <p className="mt-3 text-[13.5px] font-bold text-ink">
                {nivelInfo[nivel].label}
              </p>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">
                {nivelInfo[nivel].desc}
              </p>
            </div>
          ))}
        </div>
      </Seccion>

      {/* 3 · Funciones del cargo — apiladas de arriba hacia abajo, tonos
          pastel alternados (emerald / navy suave), con el numeral como
          marca de agua: es el "núcleo" de 6 piezas que menciona la intro. */}
      <Seccion
        n={3}
        titulo="Funciones del cargo de RR.HH."
        desc={funcionesIntro}
        gapContenido="mt-8"
      >
        <div className="flex flex-col gap-3">
          {funciones.map((f, i) => {
            const esEmerald = i % 2 === 0;
            return (
              <div
                key={f.bloque}
                className={`dg-fade-up relative flex items-start gap-4 overflow-hidden rounded-2xl p-5 ${
                  esEmerald ? "bg-emerald-50" : "bg-[#e8ecf4]"
                }`}
                style={{ animationDelay: `${i * 0.05}s` }}
              >
                <span
                  aria-hidden
                  className={`pointer-events-none absolute -right-1 -top-7 select-none font-display text-[4.5rem] font-bold leading-none ${
                    esEmerald ? "text-emerald-700/10" : "text-navy-900/[0.06]"
                  }`}
                >
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span
                  className={`relative flex h-11 w-11 flex-none items-center justify-center rounded-xl text-white ${
                    esEmerald ? "bg-emerald-600" : "bg-navy-800"
                  }`}
                >
                  <svg
                    className="h-5 w-5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.7}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden
                  >
                    {iconoFuncion[f.bloque]}
                  </svg>
                </span>
                <div className="relative min-w-0 pr-16 sm:flex sm:items-baseline sm:gap-6 sm:pr-24">
                  <h3 className="flex-none font-display text-[17px] font-bold text-ink sm:w-56">
                    {f.bloque}
                  </h3>
                  <p className="mt-1.5 text-[14.5px] leading-relaxed text-copy sm:mt-0">
                    {f.detalle}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </Seccion>
    </div>
  );
}
