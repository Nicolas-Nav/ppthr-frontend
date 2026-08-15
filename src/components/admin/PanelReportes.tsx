"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";

interface Conteo {
  label: string;
  n: number;
}

interface Promedio {
  label: string;
  promedio: number;
}

interface Resumen {
  cartera: {
    totalEmpresas: number;
    totalClientesSuite: number;
    porTamano: Conteo[];
    porSector: Conteo[];
    porRubro: Conteo[];
    porRegion: Conteo[];
    serviciosContratados: Conteo[];
  };
  madurez: {
    diagnosticosCompletados: number;
    madurezGlobalPromedio: number | null;
    porNivel: { nivel: number; n: number }[];
    porDimension: { dimension: string; promedio: number }[];
    porSector: Promedio[];
    porTamano: Promedio[];
    evolucion: { mes: string; promedio: number }[];
  };
  conversion: {
    leads: number;
    diagnosticosIniciados: number;
    diagnosticosCompletados: number;
    tasaFinalizacion: number | null;
    conversionServicioPct: number | null;
    solicitudes: number;
    empresasConCompletado: number;
    empresasConServicio: number;
    ingresosUf: number;
    mrrUf: number;
    arrUf: number;
  };
  brechas: {
    top: Conteo[];
    porDimension: Conteo[];
    porSector: Conteo[];
    porTamano: Conteo[];
    costoDesordenClp: number;
  };
  benchmarking: {
    madurezPorSector: Promedio[];
    madurezPorTamano: Promedio[];
    percentilesPorDimension: {
      dimension: string;
      p25: number;
      p50: number;
      p75: number;
    }[];
  };
  cumplimiento: {
    pctConBrechasLegales: number | null;
    temasLegales: Conteo[];
    costoLegalClp: number;
  };
  uso: {
    tiempoPromedioMin: number | null;
    abandono: {
      sinResponder: number;
      porDimension: { dimension: string; cantidad: number }[];
    };
    porModulo: { modulo: string; etiqueta: string; aperturas: number }[];
  };
}

// Formatea CLP abreviado a millones ("$25,1M"), como en los informes.
function clpM(n: number): string {
  return "$" + (n / 1_000_000).toFixed(1).replace(".", ",") + "M";
}

// Muestra una duración en minutos como texto legible: "45 min", "3 h 20 min"
// o "14 días 12 h" según la magnitud (los diagnósticos suelen quedar abiertos
// varios días, así que minutos crudos se leen mal).
function duracionLegible(min: number): string {
  if (min < 60) return `${min} min`;
  if (min < 1440) {
    const h = Math.floor(min / 60);
    const m = min % 60;
    return m ? `${h} h ${m} min` : `${h} h`;
  }
  const dias = Math.floor(min / 1440);
  const h = Math.floor((min % 1440) / 60);
  return h ? `${dias} días ${h} h` : `${dias} días`;
}

// Rampa secuencial emerald → navy (los dos colores de marca) para datos
// ORDINALES o de parte-del-todo (tamaño, niveles): emerald como color principal
// y navy anclando el extremo oscuro. La luminancia baja de forma monótona, así
// se distinguen los tramos sin depender del matiz (a prueba de daltonismo).
const RAMPA = ["#5fd0ac", "#22b98a", "#14a47a", "#0c7d5b", "#1c3556"];
// Dos categorías nominales (servicios): emerald + navy, muy separados (ΔE 33).
const DUO = ["#14a47a", "#1c3556"];

function tonoPct(p: number): string {
  if (p < 40) return "bg-rose-500";
  if (p < 70) return "bg-amber-500";
  return "bg-emerald-500";
}
function colorPct(p: number): string {
  if (p < 40) return "#f43f5e";
  if (p < 70) return "#f59e0b";
  return "#14a47a";
}

// ── Gráficos (SVG liviano, misma técnica que RadarDiagnostico / la dona de
//    Resultados). Cada marca lleva <title>/title para hover nativo. ───────────

// Dona de composición (parte-del-todo, pocas categorías).
function Dona({
  items,
  colores,
  unidad,
}: {
  items: Conteo[];
  colores: string[];
  unidad: string;
}) {
  const total = items.reduce((s, i) => s + i.n, 0) || 1;
  const r = 42;
  const circ = 2 * Math.PI * r;
  // Largo de cada segmento y su offset acumulado, sin mutar en render.
  const lens = items.map((it) => (it.n / total) * circ);
  const offsets = lens.map((_, i) =>
    lens.slice(0, i).reduce((a, b) => a + b, 0),
  );
  if (items.length === 0)
    return <p className="text-[13px] text-muted">Sin datos aún.</p>;
  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row">
      <div className="relative h-32 w-32 flex-none">
        <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
          <circle
            cx="60"
            cy="60"
            r={r}
            fill="none"
            stroke="var(--color-paper-2)"
            strokeWidth="16"
          />
          {items.map((it, idx) => (
            <circle
              key={it.label}
              cx="60"
              cy="60"
              r={r}
              fill="none"
              stroke={colores[idx % colores.length]}
              strokeWidth="16"
              strokeDasharray={`${lens[idx]} ${circ - lens[idx]}`}
              strokeDashoffset={-offsets[idx]}
            >
              <title>{`${it.label}: ${it.n} (${Math.round((it.n / total) * 100)}%)`}</title>
            </circle>
          ))}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display text-2xl font-bold tabular-nums text-ink">
            {total}
          </span>
          <span className="text-[9px] font-semibold uppercase tracking-wide text-muted">
            {unidad}
          </span>
        </div>
      </div>
      <ul className="min-w-0 flex-1 space-y-1.5">
        {items.map((it, idx) => (
          <li key={it.label} className="flex items-center gap-2 text-[13px]">
            <span
              className="h-2.5 w-2.5 flex-none rounded-sm"
              style={{ background: colores[idx % colores.length] }}
            />
            <span className="flex-1 truncate text-copy" title={it.label}>
              {it.label}
            </span>
            <span className="tabular-nums font-semibold text-ink">{it.n}</span>
            <span className="w-9 text-right tabular-nums text-muted">
              {Math.round((it.n / total) * 100)}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// Columnas verticales (magnitud sobre una categoría ordinal, ej. niveles 1–5).
function Columnas({
  items,
  colores,
}: {
  items: { label: string; valor: number }[];
  colores?: string[];
}) {
  const max = Math.max(1, ...items.map((i) => i.valor));
  return (
    <div className="flex h-40 items-end justify-between gap-3">
      {items.map((it, idx) => (
        <div
          key={it.label}
          className="flex h-full flex-1 flex-col items-center justify-end gap-1.5"
          title={`${it.label}: ${it.valor}`}
        >
          <span className="text-[12px] font-bold tabular-nums text-ink">
            {it.valor}
          </span>
          <div
            className="w-full rounded-t-md transition-[height] duration-500"
            style={{
              height: `${(it.valor / max) * 100}%`,
              minHeight: it.valor > 0 ? 4 : 0,
              background: colores?.[idx % colores.length] ?? "#14a47a",
            }}
          />
          <span className="text-[11px] text-muted">{it.label}</span>
        </div>
      ))}
    </div>
  );
}

// Gauge radial para un único % (madurez global).
function Gauge({ pct, sub }: { pct: number; sub: string }) {
  const r = 52;
  const circ = 2 * Math.PI * r;
  const frac = Math.max(0, Math.min(100, pct)) / 100;
  const color = colorPct(pct);
  return (
    <div className="relative mx-auto h-36 w-36">
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
        <circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          stroke="var(--color-paper-2)"
          strokeWidth="12"
        />
        <circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={`${frac * circ} ${circ}`}
          style={{ transition: "stroke-dasharray .8s ease" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span
          className="font-display text-3xl font-bold tabular-nums"
          style={{ color }}
        >
          {pct}%
        </span>
        <span className="mt-0.5 max-w-[86px] text-center text-[10px] uppercase leading-tight tracking-wide text-muted">
          {sub}
        </span>
      </div>
    </div>
  );
}

// Línea + área para una serie temporal (evolución de la madurez).
function LineaArea({ items }: { items: { label: string; pct: number }[] }) {
  if (items.length === 0)
    return <p className="text-[13px] text-muted">Sin datos aún.</p>;
  const W = 560;
  const H = 170;
  const pad = 26;
  const n = items.length;
  const x = (i: number) =>
    n === 1 ? W / 2 : pad + (i * (W - 2 * pad)) / (n - 1);
  const y = (v: number) => H - pad - (v / 100) * (H - 2 * pad);
  const pts = items.map((it, i) => [x(i), y(it.pct)] as const);
  const linea = pts.map((p, i) => `${i ? "L" : "M"}${p[0]},${p[1]}`).join(" ");
  const area = `${linea} L${pts[n - 1][0]},${H - pad} L${pts[0][0]},${H - pad} Z`;
  return (
    <div className="overflow-x-auto">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-44 w-full min-w-[440px]">
        <defs>
          <linearGradient id="repArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#14a47a" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#14a47a" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0, 50, 100].map((g) => (
          <g key={g}>
            <line
              x1={pad}
              x2={W - pad}
              y1={y(g)}
              y2={y(g)}
              stroke="var(--color-line)"
              strokeWidth="1"
            />
            <text
              x={pad - 8}
              y={y(g) + 3}
              textAnchor="end"
              fontSize="9"
              fill="var(--color-muted)"
            >
              {g}
            </text>
          </g>
        ))}
        <path d={area} fill="url(#repArea)" />
        <path
          d={linea}
          fill="none"
          stroke="#14a47a"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {pts.map((p, i) => (
          <g key={items[i].label}>
            <circle
              cx={p[0]}
              cy={p[1]}
              r="4"
              fill="#14a47a"
              stroke="#fff"
              strokeWidth="1.5"
            >
              <title>{`${items[i].label}: ${items[i].pct}%`}</title>
            </circle>
            <text
              x={p[0]}
              y={H - 9}
              textAnchor="middle"
              fontSize="9"
              fill="var(--color-muted)"
            >
              {items[i].label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

// Rango de percentiles P25–P75 con marca en P50 (benchmarking por dimensión).
function RangoPercentiles({
  items,
}: {
  items: { dimension: string; p25: number; p50: number; p75: number }[];
}) {
  if (items.length === 0)
    return <p className="text-[13px] text-muted">Sin datos aún.</p>;
  return (
    <div className="space-y-3">
      {/* Leyenda */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-5 rounded-sm bg-emerald-500/30" /> mitad
          típica de las empresas (P25–P75)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-3.5 w-[3px] rounded bg-emerald-600" />{" "}
          empresa mediana (P50)
        </span>
      </div>
      {/* Eje 0–50–100 alineado con las barras */}
      <div className="flex items-center gap-3 text-[10px] tabular-nums text-muted">
        <span className="w-44 shrink-0" />
        <div className="relative h-4 flex-1">
          <span className="absolute left-0">0%</span>
          <span className="absolute left-1/4 -translate-x-1/2">25</span>
          <span className="absolute left-1/2 -translate-x-1/2">50</span>
          <span className="absolute left-3/4 -translate-x-1/2">75</span>
          <span className="absolute right-0">100%</span>
        </div>
        <span className="w-20 shrink-0" />
      </div>
      {items.map((d) => (
        <div key={d.dimension} className="flex items-center gap-3">
          <span
            className="w-44 shrink-0 truncate text-[13px] text-copy"
            title={d.dimension}
          >
            {d.dimension}
          </span>
          <div className="relative h-5 flex-1 rounded-full bg-paper-2">
            {/* líneas de referencia 25/50/75 */}
            {[25, 50, 75].map((g) => (
              <span
                key={g}
                className="absolute inset-y-0 w-px bg-white/70"
                style={{ left: `${g}%` }}
              />
            ))}
            <div
              className="absolute inset-y-0 rounded-full bg-emerald-500/30"
              style={{
                left: `${d.p25}%`,
                width: `${Math.max(0, d.p75 - d.p25)}%`,
              }}
              title={`El 50% central va de ${d.p25}% a ${d.p75}%`}
            />
            <div
              className="absolute inset-y-0 w-[3px] rounded bg-emerald-600"
              style={{ left: `calc(${d.p50}% - 1.5px)` }}
              title={`Mediana (P50): ${d.p50}%`}
            />
          </div>
          <span className="w-20 shrink-0 text-right text-[11px] tabular-nums text-muted">
            {d.p25} · <b className="text-ink">{d.p50}</b> · {d.p75}
          </span>
        </div>
      ))}
    </div>
  );
}

// Embudo de conversión (iniciados → completados → solicitaron servicio).
function Funnel({ pasos }: { pasos: { label: string; valor: number }[] }) {
  const max = Math.max(1, ...pasos.map((p) => p.valor));
  return (
    <div className="space-y-2">
      {pasos.map((p, i) => {
        const pct = pasos[0].valor
          ? Math.round((p.valor / pasos[0].valor) * 100)
          : 0;
        return (
          <div key={p.label} className="flex items-center gap-3">
            <span className="w-44 shrink-0 text-[13px] text-copy">
              {p.label}
            </span>
            <div className="h-7 flex-1 rounded-lg bg-paper-2">
              <div
                className="flex h-full items-center rounded-lg bg-gradient-to-r from-emerald-600 to-emerald-400 px-2.5 text-[12px] font-bold text-white transition-[width] duration-500"
                style={{ width: `${Math.max((p.valor / max) * 100, 9)}%` }}
              >
                {p.valor}
              </div>
            </div>
            <span className="w-10 shrink-0 text-right text-[12px] font-semibold tabular-nums text-muted">
              {i === 0 ? "" : `${pct}%`}
            </span>
          </div>
        );
      })}
    </div>
  );
}

// Distribución por conteo: barra proporcional al mayor valor (colas largas).
// `labelAncho` + `wrap` permiten etiquetas anchas a 2 líneas (ej. preguntas del
// banco de brechas, que son largas y no deben truncarse).
function BarrasConteo({
  items,
  labelAncho = "w-40",
  wrap = false,
}: {
  items: Conteo[];
  labelAncho?: string;
  wrap?: boolean;
}) {
  const max = Math.max(1, ...items.map((i) => i.n));
  if (items.length === 0)
    return <p className="text-[13px] text-muted">Sin datos aún.</p>;
  return (
    <div className="space-y-2">
      {items.map((i) => (
        <div key={i.label} className="flex items-center gap-3">
          <span
            className={`${labelAncho} shrink-0 text-[13px] text-copy ${
              wrap ? "line-clamp-2 leading-snug" : "truncate"
            }`}
            title={i.label}
          >
            {i.label}
          </span>
          <div className="h-2.5 flex-1 rounded-full bg-paper-2">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-600 to-emerald-400"
              style={{ width: `${(i.n / max) * 100}%` }}
            />
          </div>
          <span className="w-6 shrink-0 text-right text-[13px] tabular-nums text-ink">
            {i.n}
          </span>
        </div>
      ))}
    </div>
  );
}

// Los "temas legales" vienen como "ENTIDAD · TEMA — referencia legal" y casi
// todos comparten el prefijo "Dirección del Trabajo", así que truncados se ven
// iguales. Se separa la entidad (como chip) del tema (etiqueta legible).
function parseSubarea(s: string): { entidad: string; tema: string } {
  const partes = s.split(" · ");
  if (partes.length < 2) return { entidad: "", tema: s };
  const entidadRaw = partes[0].trim();
  const tema = partes.slice(1).join(" · ").split(" — ")[0].trim();
  const entidad = /DIRECCI[ÓO]N DEL TRABAJO/i.test(entidadRaw)
    ? "DT"
    : /SEREMI/i.test(entidadRaw)
      ? "SEREMI"
      : /SUSESO|MUTUALIDAD/i.test(entidadRaw)
        ? "SUSESO"
        : entidadRaw;
  return { entidad, tema };
}
// Pasa un texto EN MAYÚSCULAS a "Frase normal"; deja el resto tal cual.
function fraseNormal(s: string): string {
  return s === s.toUpperCase()
    ? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase()
    : s;
}

function TemasLegales({ items }: { items: Conteo[] }) {
  const max = Math.max(1, ...items.map((i) => i.n));
  if (items.length === 0)
    return <p className="text-[13px] text-muted">Sin datos aún.</p>;
  return (
    <div className="space-y-2.5">
      {items.map((i) => {
        const { entidad, tema } = parseSubarea(i.label);
        return (
          <div key={i.label} className="flex items-center gap-3">
            <span
              className="flex w-56 shrink-0 items-center gap-2 sm:w-72"
              title={i.label}
            >
              {entidad && (
                <span className="flex-none rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-700">
                  {entidad}
                </span>
              )}
              <span className="truncate text-[13px] font-medium text-copy">
                {fraseNormal(tema)}
              </span>
            </span>
            <div className="h-2.5 flex-1 rounded-full bg-paper-2">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-500 to-amber-400"
                style={{ width: `${(i.n / max) * 100}%` }}
              />
            </div>
            <span className="w-6 shrink-0 text-right text-[13px] tabular-nums text-ink">
              {i.n}
            </span>
          </div>
        );
      })}
    </div>
  );
}

// Barra de porcentaje 0-100 con semáforo (madurez por dimensión/segmento).
function BarrasPct({ items }: { items: { label: string; pct: number }[] }) {
  if (items.length === 0)
    return <p className="text-[13px] text-muted">Sin datos aún.</p>;
  return (
    <div className="space-y-2">
      {items.map((i) => (
        <div key={i.label} className="flex items-center gap-3">
          <span
            className="w-44 shrink-0 truncate text-[13px] text-copy"
            title={i.label}
          >
            {i.label}
          </span>
          <div className="h-2.5 flex-1 rounded-full bg-paper-2">
            <div
              className={`h-full rounded-full ${tonoPct(i.pct)}`}
              style={{ width: `${i.pct}%` }}
            />
          </div>
          <span className="w-10 shrink-0 text-right text-[13px] tabular-nums text-ink">
            {i.pct}%
          </span>
        </div>
      ))}
    </div>
  );
}

// ── Tarjetas ─────────────────────────────────────────────────────────────────

type Tono = "ink" | "emerald" | "amber";
const tonoValor: Record<Tono, string> = {
  ink: "text-ink",
  emerald: "text-emerald-700",
  amber: "text-amber-600",
};
const tonoAccent: Record<Tono, string> = {
  ink: "bg-navy-700",
  emerald: "bg-emerald-500",
  amber: "bg-amber-500",
};

// KPI con franja de acento arriba. `desc` = para qué sirve (del doc interno).
function StatTile({
  label,
  valor,
  sub,
  desc,
  tono = "ink",
}: {
  label: string;
  valor: string;
  sub?: string;
  desc?: string;
  tono?: Tono;
}) {
  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-[0_1px_2px_rgba(12,26,51,0.04)]">
      <span className={`h-1 w-full ${tonoAccent[tono]}`} />
      <div className="flex flex-1 flex-col p-4">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
          {label}
        </p>
        <p
          className={`mt-1 font-display text-[26px] font-bold leading-none tabular-nums ${tonoValor[tono]}`}
        >
          {valor}
        </p>
        {sub && <p className="mt-1 text-[12px] text-muted">{sub}</p>}
        {desc && (
          <p className="mt-auto pt-3 text-[11.5px] leading-relaxed text-muted">
            {desc}
          </p>
        )}
      </div>
    </div>
  );
}

function Card({
  titulo,
  desc,
  children,
  className,
}: {
  titulo: string;
  desc?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-2xl border border-line bg-white p-5 shadow-[0_1px_2px_rgba(12,26,51,0.04)] ${className ?? ""}`}
    >
      <h3 className="font-display text-[15px] font-bold text-ink">{titulo}</h3>
      {desc && (
        <p className="mt-0.5 text-[12px] leading-relaxed text-muted">{desc}</p>
      )}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Familia({
  letra,
  titulo,
  descripcion,
  children,
}: {
  letra: string;
  titulo: string;
  descripcion: string;
  children: React.ReactNode;
}) {
  return (
    <section className="dg-fade-up">
      <div className="mb-4 flex items-start gap-3.5">
        <span className="flex h-11 w-11 flex-none items-center justify-center rounded-xl bg-navy-900 font-display text-lg font-bold text-emerald-300">
          {letra}
        </span>
        <div className="min-w-0">
          <h2 className="font-display text-xl font-bold tracking-tight text-ink">
            {titulo}
          </h2>
          <p className="mt-0.5 max-w-3xl text-[13px] leading-relaxed text-copy">
            {descripcion}
          </p>
        </div>
      </div>
      {children}
    </section>
  );
}

export function PanelReportes() {
  const [data, setData] = useState<Resumen | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let vivo = true;
    api
      .get<Resumen>("/reportes/resumen")
      .then((d) => {
        if (vivo) setData(d);
      })
      .catch((e: unknown) => {
        if (vivo)
          setError(
            e instanceof Error
              ? e.message
              : "No se pudieron cargar los reportes.",
          );
      });
    return () => {
      vivo = false;
    };
  }, []);

  if (error) return <p className="mt-8 text-sm text-rose-600">{error}</p>;
  if (!data)
    return <p className="mt-8 text-sm text-muted">Cargando reportes…</p>;

  const {
    cartera,
    madurez,
    conversion,
    brechas,
    benchmarking,
    cumplimiento,
    uso,
  } = data;

  return (
    <div className="mt-8 space-y-10">
      {/* Encabezado del panel */}
      <header className="dg-fade-up overflow-hidden rounded-2xl bg-gradient-to-br from-navy-900 to-navy-800 p-6 text-ondark sm:p-8">
        <p className="dg-eyebrow text-emerald-300">
          Panel del administrador · Uso interno PPT HR
        </p>
        <h1 className="mt-2 font-display text-2xl font-bold tracking-tight sm:text-[28px]">
          Reportes e indicadores de la cartera
        </h1>
        <p className="mt-3 max-w-3xl text-[14px] leading-relaxed text-ondark-soft">
          Qué medir con los datos que se van acumulando de todas las empresas
          que contratan la Suite y el Diagnóstico. Es de uso interno de PPT HR
          como dueño y administrador del sistema.{" "}
          <strong className="text-ondark">No es la vista del cliente</strong>.
          Todos los datos se muestran{" "}
          <strong className="text-ondark">agregados y anonimizados</strong>,
          nunca identificables por empresa (Ley 21.719).
        </p>
      </header>

      {cartera.totalEmpresas === 0 ? (
        <p className="text-sm text-muted">
          Todavía no hay datos para reportar. Aparecerán cuando se registren
          empresas y diagnósticos.
        </p>
      ) : (
        <>
          {/* A. Cartera de clientes */}
          <Familia
            letra="A"
            titulo="Cartera de clientes"
            descripcion="Visión general de la base: tamaño, segmentos, geografía y qué servicios se contratan."
          >
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="grid content-start gap-3 sm:grid-cols-2">
                <StatTile
                  label="Empresas activas"
                  valor={String(cartera.totalEmpresas)}
                  desc="Tamaño de la base; evolución del negocio."
                />
                <StatTile
                  label="Clientes Suite"
                  valor={String(cartera.totalClientesSuite)}
                  sub="empresas que contrataron"
                  desc="Cuántos leads del diagnóstico pasaron a la Suite."
                  tono="emerald"
                />
              </div>
              <Card
                titulo="Distribución por tamaño"
                desc="Saber a qué segmento estás llegando (micro, pequeña, mediana…)."
              >
                <Dona
                  items={cartera.porTamano}
                  colores={RAMPA}
                  unidad="empresas"
                />
              </Card>
              <Card
                titulo="Servicios contratados"
                desc="Qué se vende más; oportunidades de venta cruzada."
              >
                <Dona
                  items={cartera.serviciosContratados}
                  colores={DUO}
                  unidad="contrat."
                />
              </Card>
              <Card
                titulo="Distribución por sector"
                desc="Identificar industrias donde tienes más tracción."
              >
                <BarrasConteo items={cartera.porSector} />
              </Card>
              <Card
                titulo="Distribución por rubro"
                desc="Identificar industrias donde tienes más tracción (top 10)."
              >
                <BarrasConteo items={cartera.porRubro.slice(0, 10)} />
              </Card>
              <Card
                titulo="Distribución geográfica (región)"
                desc="Foco comercial y detección de zonas sin cobertura."
              >
                <BarrasConteo items={cartera.porRegion} />
              </Card>
            </div>
          </Familia>

          {/* B. Madurez agregada */}
          <Familia
            letra="B"
            titulo="Madurez agregada de la cartera"
            descripcion="Foto del nivel de madurez de las PYMEs que atiendes y cómo evoluciona con la Suite."
          >
            <div className="grid gap-4 lg:grid-cols-3">
              <Card
                titulo="Madurez global promedio"
                desc="Foto general del nivel de las PYMEs que atiendes."
              >
                <Gauge pct={madurez.madurezGlobalPromedio ?? 0} sub="madurez" />
                <p className="mt-2 text-center text-[12px] text-muted">
                  {madurez.diagnosticosCompletados} diagnóstico
                  {madurez.diagnosticosCompletados === 1 ? "" : "s"} completado
                  {madurez.diagnosticosCompletados === 1 ? "" : "s"}
                </p>
              </Card>
              <div className="lg:col-span-2">
                <Card
                  titulo="Empresas por nivel de madurez (1–5)"
                  desc="Cuántas empresas están en cada nivel de madurez."
                >
                  <Columnas
                    items={madurez.porNivel.map((x) => ({
                      label: String(x.nivel),
                      valor: x.n,
                    }))}
                    colores={RAMPA}
                  />
                </Card>
              </div>
              <div className="lg:col-span-3">
                <Card
                  titulo="Madurez promedio por dimensión"
                  desc="Dónde están más débiles en conjunto (las 8 dimensiones)."
                >
                  <BarrasPct
                    items={madurez.porDimension.map((d) => ({
                      label: d.dimension,
                      pct: d.promedio,
                    }))}
                  />
                </Card>
              </div>
              <Card
                titulo="Madurez por industria (sector)"
                desc="Base para el benchmarking de mercado."
              >
                <BarrasPct
                  items={madurez.porSector.map((d) => ({
                    label: d.label,
                    pct: d.promedio,
                  }))}
                />
              </Card>
              <Card
                titulo="Madurez por tamaño"
                desc="Base para el benchmarking de mercado."
              >
                <BarrasPct
                  items={madurez.porTamano.map((d) => ({
                    label: d.label,
                    pct: d.promedio,
                  }))}
                />
              </Card>
              <Card
                titulo="Evolución de la madurez"
                desc="Si las empresas mejoran tras usar la Suite (impacto)."
              >
                <LineaArea
                  items={madurez.evolucion.map((e) => ({
                    label: e.mes,
                    pct: e.promedio,
                  }))}
                />
              </Card>
            </div>
          </Familia>

          {/* C. Brechas más frecuentes */}
          <Familia
            letra="C"
            titulo="Brechas más frecuentes"
            descripcion="El “oro comercial”: las carencias más comunes de la cartera, para afinar la oferta a medida."
          >
            {/* Fila 1: costo (compacto) + brechas por industria y por tamaño */}
            <div className="grid gap-4 lg:grid-cols-3">
              <StatTile
                label="Costo del desorden (cartera)"
                valor={clpM(brechas.costoDesordenClp)}
                sub="exposición legal + rotación estimada"
                desc="Cuánto “vale” el desorden en la cartera, en pesos (mensaje de marca)."
                tono="amber"
              />
              <Card
                titulo="Brechas por industria (sector)"
                desc="Qué le falta específicamente a cada rubro (oferta a medida)."
              >
                <BarrasConteo items={brechas.porSector} />
              </Card>
              <Card
                titulo="Brechas por tamaño"
                desc="Cómo cambia la necesidad según se crece."
              >
                <BarrasConteo items={brechas.porTamano} />
              </Card>
            </div>
            {/* Fila 2: Top brechas (ancho, preguntas completas) + por dimensión */}
            <div className="mt-4 grid gap-4 lg:grid-cols-3">
              <div className="lg:col-span-2">
                <Card
                  titulo="Top brechas transversales"
                  desc="Las carencias más comunes en toda la cartera."
                >
                  <BarrasConteo
                    items={brechas.top}
                    labelAncho="w-56 sm:w-80"
                    wrap
                  />
                </Card>
              </div>
              <Card
                titulo="Brechas por dimensión"
                desc="En qué área se concentran los vacíos."
              >
                <BarrasConteo items={brechas.porDimension} />
              </Card>
            </div>
          </Familia>

          {/* D. Benchmarking de mercado */}
          <Familia
            letra="D"
            titulo="Benchmarking de mercado"
            descripcion="Referencias de mercado por industria y tamaño; dónde está una empresa respecto a su segmento."
          >
            <Card
              titulo="Percentiles de madurez por dimensión"
              desc="Cómo se reparte la madurez de la cartera en cada dimensión: la barra clara es la “zona típica” (la mitad central de las empresas) y la línea es la empresa mediana. Sirve para comparar a un cliente contra su segmento."
            >
              <RangoPercentiles items={benchmarking.percentilesPorDimension} />
              <p className="mt-4 border-t border-line pt-3 text-[12px] leading-relaxed text-muted">
                Ejemplo: <b className="text-ink">50 · 70 · 79</b> significa que
                el 25 % de las empresas saca menos de 50 %, la mediana es 70 % y
                el 75 % saca menos de 79 %. Con pocos diagnósticos estos números
                son referenciales; ganan precisión con más volumen de cartera.
              </p>
            </Card>
          </Familia>

          {/* E. Cumplimiento y orden legal */}
          <Familia
            letra="E"
            titulo="Cumplimiento y orden legal (dimensión DT)"
            descripcion="Dimensiona la necesidad de ordenar lo legal, sin vender miedo."
          >
            <div className="grid gap-4 lg:grid-cols-3">
              <StatTile
                label="Empresas con brechas legales"
                valor={
                  cumplimiento.pctConBrechasLegales != null
                    ? `${cumplimiento.pctConBrechasLegales}%`
                    : "Sin datos"
                }
                sub="de las que completaron el diagnóstico"
                desc="Dimensiona la necesidad de ordenar (sin vender miedo)."
                tono="amber"
              />
              <StatTile
                label="Costo del desorden legal"
                valor={clpM(cumplimiento.costoLegalClp)}
                sub="exposición a multas DT (agregado)"
                desc="En pesos; refuerza el mensaje de ordenar para profesionalizar."
                tono="amber"
              />
              <div className="lg:col-span-3">
                <Card
                  titulo="Temas legales más recurrentes"
                  desc="Contratos, jornada, Ley Karin, higiene y seguridad, etc. La etiqueta muestra el tema; el chip, la entidad fiscalizadora."
                >
                  <TemasLegales items={cumplimiento.temasLegales} />
                </Card>
              </div>
            </div>
          </Familia>

          {/* F. Negocio y conversión */}
          <Familia
            letra="F"
            titulo="Negocio y conversión"
            descripcion="Del interés al pago: finalización del diagnóstico, conversión a servicios e ingresos."
          >
            <div className="grid gap-4 lg:grid-cols-3">
              <div className="grid content-start gap-3 sm:grid-cols-2 lg:col-span-1">
                <StatTile
                  label="Leads generados"
                  valor={String(conversion.leads)}
                  sub="informes solicitados"
                  desc="Volumen de interesados que dejan sus datos."
                />
                <StatTile
                  label="Conversión a servicio"
                  valor={
                    conversion.conversionServicioPct != null
                      ? `${conversion.conversionServicioPct}%`
                      : "Sin datos"
                  }
                  sub="de los que completaron"
                  desc="Qué % de diagnósticos pasa a servicio de pago."
                />
                <StatTile
                  label="Ingresos por servicios"
                  valor={`${conversion.ingresosUf} UF`}
                  sub={`${conversion.solicitudes} solicitud${
                    conversion.solicitudes === 1 ? "" : "es"
                  }`}
                  desc="Ventas de Plan de Acción y Acompañamiento."
                  tono="emerald"
                />
                <StatTile
                  label="MRR · Acompañamiento"
                  valor={`${conversion.mrrUf} UF`}
                  sub={`ARR ${conversion.arrUf} UF (proyección 12 m)`}
                  desc="Base recurrente del negocio; su versión anual es la proyección a 12 meses."
                  tono="emerald"
                />
              </div>
              <div className="lg:col-span-2">
                <Card
                  titulo="Embudo comercial (del interés al pago)"
                  desc="Empresas de la cartera que avanzan de registrarse a completar el diagnóstico y contratar un servicio."
                >
                  <Funnel
                    pasos={[
                      {
                        label: "Empresas registradas",
                        valor: conversion.leads,
                      },
                      {
                        label: "Completaron el diagnóstico",
                        valor: conversion.empresasConCompletado,
                      },
                      {
                        label: "Contrataron un servicio",
                        valor: conversion.empresasConServicio,
                      },
                    ]}
                  />
                  <p className="mt-3 text-[12px] text-muted">
                    Conteo por empresa (no por solicitud); cada barra es el %
                    respecto a las empresas registradas.
                  </p>
                </Card>
              </div>
            </div>
          </Familia>

          {/* G. Uso del producto */}
          <Familia
            letra="G"
            titulo="Uso del producto"
            descripcion="Cómo se usa la Suite y el diagnóstico, para mejorar el instrumento."
          >
            <div className="grid gap-4 lg:grid-cols-3">
              <div className="grid content-start gap-3">
                <StatTile
                  label="Tiempo promedio del diagnóstico"
                  valor={
                    uso.tiempoPromedioMin != null
                      ? duracionLegible(uso.tiempoPromedioMin)
                      : "Sin datos"
                  }
                  sub="desde que se inicia hasta finalizar"
                  desc="Tiempo promedio en completar el diagnóstico."
                />
                <StatTile
                  label="Diagnósticos abandonados"
                  valor={String(
                    uso.abandono.sinResponder +
                      uso.abandono.porDimension.reduce(
                        (s, d) => s + d.cantidad,
                        0,
                      ),
                  )}
                  sub={`${uso.abandono.sinResponder} sin ninguna respuesta`}
                  desc="Puntos de abandono (por módulo y por pregunta) para mejorar el instrumento."
                  tono="amber"
                />
              </div>
              <Card
                titulo="Aperturas por módulo de la Suite"
                desc="Módulos más y menos usados de la Suite."
              >
                <BarrasConteo
                  items={uso.porModulo.map((m) => ({
                    label: m.etiqueta,
                    n: m.aperturas,
                  }))}
                />
              </Card>
              <Card
                titulo="Abandono por dimensión"
                desc="En qué punto del diagnóstico se está quedando la gente (última respondida)."
              >
                <BarrasConteo
                  items={uso.abandono.porDimension.map((d) => ({
                    label: d.dimension,
                    n: d.cantidad,
                  }))}
                />
              </Card>
            </div>
          </Familia>
        </>
      )}
    </div>
  );
}
