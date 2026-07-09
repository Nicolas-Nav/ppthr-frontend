"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { DimensionIcon } from "@/components/brand/DimensionIcon";
import { ControlPregunta } from "@/components/encuesta/ControlPregunta";
import { api } from "@/lib/api";
import { metaDe, ordenDe } from "@/lib/modulos";
import { statsDe, statsGlobales, type Stats } from "@/lib/stats";
import type {
  DimensionProgreso,
  GuardarRespuestaInput,
  PreguntaProgreso,
  Progreso,
} from "@/types/encuesta";
import type { Diagnostico } from "@/types";

/** Aplica una respuesta al progreso en memoria y recalcula los avances. */
function aplicarLocal(
  prog: Progreso,
  preguntaId: number,
  campos: Omit<GuardarRespuestaInput, "preguntaId">,
): Progreso {
  const dimensiones = prog.dimensiones.map((dim) => {
    let cambiada = false;
    const preguntas = dim.preguntas.map((p) => {
      if (p.id !== preguntaId) return p;
      cambiada = true;
      return {
        ...p,
        respondida: true,
        valorEscala: campos.valorEscala ?? null,
        valorCumplimiento: campos.valorCumplimiento ?? null,
        valorFactual: campos.valorFactual ?? null,
      };
    });
    if (!cambiada) return dim;
    const totalRespondidas = preguntas.filter((p) => p.respondida).length;
    return {
      ...dim,
      preguntas,
      totalRespondidas,
      porcentajeAvance: dim.totalPreguntas
        ? Math.round((totalRespondidas / dim.totalPreguntas) * 100)
        : 0,
    };
  });
  const totalRespondidas = dimensiones.reduce(
    (s, d) => s + d.totalRespondidas,
    0,
  );
  return {
    ...prog,
    dimensiones,
    totalRespondidas,
    porcentajeAvance: prog.totalPreguntas
      ? Math.round((totalRespondidas / prog.totalPreguntas) * 100)
      : 0,
  };
}

/** Quita emojis y símbolos sueltos de los nombres de subárea del banco. */
function limpiarSubarea(s: string): string {
  return s
    .replace(/\p{Extended_Pictographic}/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Agrupa las preguntas de un módulo por subárea, preservando el orden. */
function agruparPorSubarea(preguntas: PreguntaProgreso[]) {
  const grupos: { subarea: string; preguntas: PreguntaProgreso[] }[] = [];
  for (const p of preguntas) {
    const ultimo = grupos[grupos.length - 1];
    if (!ultimo || ultimo.subarea !== p.subarea) {
      grupos.push({ subarea: p.subarea, preguntas: [p] });
    } else {
      ultimo.preguntas.push(p);
    }
  }
  return grupos;
}

const RESUMEN = "__resumen__";

export function EncuestaModulos({ token }: { token: string }) {
  const router = useRouter();
  const [progreso, setProgreso] = useState<Progreso | null>(null);
  const [empresa, setEmpresa] = useState<string | null>(null);
  const [vista, setVista] = useState<string>(RESUMEN);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [errorGuardado, setErrorGuardado] = useState<string | null>(null);
  const [finalizando, setFinalizando] = useState(false);

  useEffect(() => {
    let vivo = true;
    (async () => {
      try {
        const [prog, diag] = await Promise.all([
          api.get<Progreso>(`/encuestas/${token}/progreso`),
          api.get<Diagnostico & { empresa?: { razonSocial: string } }>(
            `/encuestas/${token}`,
          ),
        ]);
        if (!vivo) return;
        if (diag?.estado === "COMPLETADO") {
          router.replace(`/resultados/${token}`);
          return;
        }
        setProgreso(prog);
        setEmpresa(diag?.empresa?.razonSocial ?? null);
      } catch {
        if (vivo) setErrorCarga("No pudimos cargar tu diagnóstico.");
      } finally {
        if (vivo) setCargando(false);
      }
    })();
    return () => {
      vivo = false;
    };
  }, [token, router]);

  const dimensionesOrdenadas = useMemo(
    () =>
      progreso
        ? [...progreso.dimensiones].sort(
            (a, b) => ordenDe(a.dimension) - ordenDe(b.dimension),
          )
        : [],
    [progreso],
  );

  const controllerIds = useMemo(() => {
    const s = new Set<number>();
    progreso?.dimensiones.forEach((d) =>
      d.preguntas.forEach((p) => {
        if (p.preguntaCondicionId) s.add(p.preguntaCondicionId);
      }),
    );
    return s;
  }, [progreso]);

  const responder = useCallback(
    async (
      pregunta: PreguntaProgreso,
      campos: Omit<GuardarRespuestaInput, "preguntaId">,
    ) => {
      setErrorGuardado(null);
      setProgreso((prev) =>
        prev ? aplicarLocal(prev, pregunta.id, campos) : prev,
      );
      setGuardando(true);
      try {
        await api.post(`/encuestas/${token}/respuestas`, {
          preguntaId: pregunta.id,
          ...campos,
        });
        if (controllerIds.has(pregunta.id)) {
          const fresh = await api.get<Progreso>(
            `/encuestas/${token}/progreso`,
          );
          setProgreso(fresh);
        }
      } catch {
        setErrorGuardado(
          "No se pudo guardar tu respuesta. Vuelve a intentarlo.",
        );
        try {
          const fresh = await api.get<Progreso>(`/encuestas/${token}/progreso`);
          setProgreso(fresh);
        } catch {
          /* se mantiene el estado local */
        }
      } finally {
        setGuardando(false);
      }
    },
    [token, controllerIds],
  );

  async function finalizar() {
    setFinalizando(true);
    setErrorGuardado(null);
    try {
      await api.post(`/encuestas/${token}/finalizar`);
      router.push(`/resultados/${token}`);
    } catch {
      setErrorGuardado("No se pudo finalizar el diagnóstico. Reintenta.");
      setFinalizando(false);
    }
  }

  if (cargando) {
    return (
      <div className="flex min-h-screen flex-1 items-center justify-center bg-paper text-muted">
        Cargando tu diagnóstico…
      </div>
    );
  }

  if (errorCarga || !progreso) {
    return (
      <div className="flex min-h-screen flex-1 flex-col items-center justify-center gap-4 bg-paper text-center">
        <p className="text-copy">{errorCarga ?? "No hay datos disponibles."}</p>
        <Link
          href="/diagnostico"
          className="text-sm font-medium text-emerald-700 underline underline-offset-2"
        >
          Volver al inicio
        </Link>
      </div>
    );
  }

  const global = statsGlobales(progreso);
  const completo =
    progreso.porcentajeAvance === 100 && progreso.totalPreguntas > 0;
  const enResumen = vista === RESUMEN;
  const dimActiva = dimensionesOrdenadas.find((d) => d.dimension === vista);

  return (
    <div className="flex min-h-screen flex-1 flex-col bg-paper">
      {/* Barra superior */}
      <header className="sticky top-0 z-30 border-b border-line bg-paper/95 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-6 gap-y-3 px-6 py-3.5">
          <Logo variant="dark" height={28} />

          <div className="order-3 w-full sm:order-2 sm:w-auto sm:flex-1">
            <div className="flex items-center gap-3">
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-paper-2">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-emerald-400 transition-[width] duration-500"
                  style={{ width: `${progreso.porcentajeAvance}%` }}
                />
              </div>
              <span className="text-[13px] font-bold tabular-nums text-ink">
                {progreso.porcentajeAvance}%
              </span>
            </div>
            <p className="mt-1 text-[12px] text-muted">
              {progreso.totalRespondidas} de {progreso.totalPreguntas}
              {guardando ? " · Guardando…" : " · Guardado automático"}
            </p>
          </div>

          <button
            onClick={finalizar}
            disabled={!completo || finalizando}
            className="order-2 rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50 sm:order-3"
          >
            {finalizando ? "Finalizando…" : "Finalizar"}
          </button>
        </div>
      </header>

      <div className="mx-auto grid w-full max-w-6xl flex-1 gap-8 px-6 py-8 lg:grid-cols-[264px_1fr]">
        {/* Sidebar */}
        <aside className="lg:sticky lg:top-24 lg:h-fit">
          {empresa && (
            <p className="mb-4 px-1 text-[13px] font-medium text-ink">
              {empresa}
            </p>
          )}
          <nav className="flex flex-col gap-1">
            <button
              onClick={() => setVista(RESUMEN)}
              className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors ${
                enResumen
                  ? "border-emerald-300 bg-white shadow-sm"
                  : "border-transparent hover:bg-white"
              }`}
            >
              <span
                className={`flex h-9 w-9 flex-none items-center justify-center rounded-lg ${
                  enResumen
                    ? "bg-emerald-500 text-white"
                    : "bg-paper-2 text-navy-700"
                }`}
              >
                <svg
                  className="h-5 w-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden
                >
                  <rect x="3" y="3" width="7" height="7" rx="1" />
                  <rect x="14" y="3" width="7" height="7" rx="1" />
                  <rect x="3" y="14" width="7" height="7" rx="1" />
                  <rect x="14" y="14" width="7" height="7" rx="1" />
                </svg>
              </span>
              <span className="text-[13px] font-semibold text-ink">Resumen</span>
            </button>

            <div className="my-1.5 h-px bg-line" />

            {dimensionesOrdenadas.map((d, i) => {
              const meta = metaDe(d.dimension);
              const activo = d.dimension === vista;
              const listo = d.porcentajeAvance === 100;
              return (
                <button
                  key={d.dimension}
                  onClick={() => setVista(d.dimension)}
                  className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors ${
                    activo
                      ? "border-emerald-300 bg-white shadow-sm"
                      : "border-transparent hover:bg-white"
                  }`}
                >
                  <span
                    className={`flex h-9 w-9 flex-none items-center justify-center rounded-lg text-[13px] font-bold tabular-nums ${
                      activo
                        ? "bg-emerald-500 text-white"
                        : "bg-paper-2 text-navy-700"
                    }`}
                  >
                    {i + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-semibold text-ink">
                      {meta.nombre}
                    </span>
                    <span className="mt-1 flex items-center gap-2">
                      <span className="h-1 flex-1 overflow-hidden rounded-full bg-paper-2">
                        <span
                          className="block h-full rounded-full bg-emerald-500 transition-[width] duration-500"
                          style={{ width: `${d.porcentajeAvance}%` }}
                        />
                      </span>
                      <span className="text-[11px] tabular-nums text-muted">
                        {d.totalRespondidas}/{d.totalPreguntas}
                      </span>
                    </span>
                  </span>
                  {listo && (
                    <svg
                      className="h-4 w-4 flex-none text-emerald-500"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2.5}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden
                    >
                      <path d="M20 6 9 17l-5-5" />
                    </svg>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Contenido */}
        <main className="min-w-0">
          {enResumen ? (
            <ResumenVista
              global={global}
              total={progreso.totalPreguntas}
              dimensiones={dimensionesOrdenadas}
              onAbrir={setVista}
            />
          ) : dimActiva ? (
            <ModuloVista dimension={dimActiva} onResponder={responder} />
          ) : null}

          {errorGuardado && (
            <p className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {errorGuardado}
            </p>
          )}
        </main>
      </div>
    </div>
  );
}

/* ---------------------------- Resumen (dashboard) ---------------------------- */

const KPIS = [
  {
    key: "respondidas" as const,
    label: "Respondidas",
    sub: "preguntas del diagnóstico",
    bg: "bg-paper-2",
    text: "text-ink",
    accent: "bg-navy-700",
  },
  {
    key: "maduro" as const,
    label: "Maduro",
    sub: "nivel 4–5 · cumple",
    bg: "bg-emerald-50",
    text: "text-emerald-700",
    accent: "bg-emerald-500",
  },
  {
    key: "parcial" as const,
    label: "Parcial",
    sub: "nivel 3",
    bg: "bg-amber-50",
    text: "text-amber-600",
    accent: "bg-amber-500",
  },
  {
    key: "brecha" as const,
    label: "Brechas",
    sub: "nivel 1–2 · no cumple",
    bg: "bg-rose-50",
    text: "text-rose-600",
    accent: "bg-rose-500",
  },
];

function ResumenVista({
  global,
  total,
  dimensiones,
  onAbrir,
}: {
  global: Stats;
  total: number;
  dimensiones: DimensionProgreso[];
  onAbrir: (dimension: string) => void;
}) {
  return (
    <div>
      <h1 className="font-display text-3xl font-bold tracking-tight text-ink">
        Tu diagnóstico
      </h1>
      <p className="mt-2 text-[15px] text-copy">
        Avanza módulo por módulo. Cada respuesta actualiza tu estado de madurez
        en vivo.
      </p>

      {/* KPI cards */}
      <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {KPIS.map((k) => {
          const valor =
            k.key === "respondidas" ? global.respondidas : global[k.key];
          return (
            <div
              key={k.key}
              className={`rounded-2xl border border-line p-4 ${k.bg}`}
            >
              <span className={`block h-1 w-8 rounded-full ${k.accent}`} />
              <p className="mt-3 text-[13px] font-semibold text-muted">
                {k.label}
              </p>
              <p
                className={`mt-0.5 font-display text-3xl font-bold tabular-nums ${k.text}`}
              >
                {valor}
                {k.key === "respondidas" && (
                  <span className="text-lg text-muted">/{total}</span>
                )}
              </p>
              <p className="mt-0.5 text-[12px] text-muted">{k.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Estado por módulo */}
      <h2 className="mt-12 font-display text-lg font-bold text-ink">
        Estado por módulo
      </h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {dimensiones.map((d, i) => (
          <ModuloCard
            key={d.dimension}
            dimension={d}
            numero={i + 1}
            onAbrir={onAbrir}
          />
        ))}
      </div>
    </div>
  );
}

function ModuloCard({
  dimension,
  numero,
  onAbrir,
}: {
  dimension: DimensionProgreso;
  numero: number;
  onAbrir: (dimension: string) => void;
}) {
  const meta = metaDe(dimension.dimension);
  const s = statsDe(dimension.preguntas);
  return (
    <button
      onClick={() => onAbrir(dimension.dimension)}
      className="group flex flex-col rounded-2xl border border-line bg-white p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-[0_14px_34px_rgba(12,26,51,0.08)]"
    >
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 flex-none items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-700">
          <DimensionIcon slug={meta.slug} className="h-6 w-6" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-[15px] font-semibold text-ink">
            {meta.nombre}
          </p>
          <p className="text-[12px] text-muted">
            {dimension.totalRespondidas}/{dimension.totalPreguntas} respondidas
          </p>
        </div>
        <span className="font-display text-lg font-bold tabular-nums text-emerald-600">
          {dimension.porcentajeAvance}%
        </span>
      </div>

      <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-paper-2">
        <div
          className="h-full rounded-full bg-emerald-500 transition-[width] duration-500"
          style={{ width: `${dimension.porcentajeAvance}%` }}
        />
      </div>

      <div className="mt-3 flex items-center gap-4 text-[12px] font-medium">
        <span className="flex items-center gap-1.5 text-emerald-700">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          {s.maduro} maduro
        </span>
        <span className="flex items-center gap-1.5 text-amber-600">
          <span className="h-2 w-2 rounded-full bg-amber-500" />
          {s.parcial} parcial
        </span>
        <span className="flex items-center gap-1.5 text-rose-600">
          <span className="h-2 w-2 rounded-full bg-rose-500" />
          {s.brecha} brecha{s.brecha === 1 ? "" : "s"}
        </span>
      </div>
    </button>
  );
}

/* ------------------------------ Vista de módulo ------------------------------ */

function ModuloVista({
  dimension,
  onResponder,
}: {
  dimension: DimensionProgreso;
  onResponder: (
    p: PreguntaProgreso,
    campos: Omit<GuardarRespuestaInput, "preguntaId">,
  ) => void;
}) {
  const meta = metaDe(dimension.dimension);
  const grupos = agruparPorSubarea(dimension.preguntas);
  const s = statsDe(dimension.preguntas);
  const esEscala = dimension.preguntas[0]?.tipoRespuesta === "ESCALA_1_5";
  let n = 0; // numeración corrida de preguntas visibles

  return (
    <section>
      <div className="rounded-2xl border border-line bg-white p-6">
        <div className="flex items-start gap-4">
          <span className="flex h-12 w-12 flex-none items-center justify-center rounded-xl bg-emerald-500 text-white">
            <DimensionIcon slug={meta.slug} className="h-6 w-6" />
          </span>
          <div className="flex-1">
            <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
              {meta.nombre}
            </h1>
            <p className="mt-0.5 text-[13px] text-muted">
              {dimension.totalRespondidas} de {dimension.totalPreguntas}{" "}
              respondidas · {dimension.porcentajeAvance}%
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 border-t border-line pt-4 text-[13px] font-medium">
          <span className="flex items-center gap-1.5 text-emerald-700">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            {s.maduro} maduro
          </span>
          <span className="flex items-center gap-1.5 text-amber-600">
            <span className="h-2 w-2 rounded-full bg-amber-500" />
            {s.parcial} parcial
          </span>
          <span className="flex items-center gap-1.5 text-rose-600">
            <span className="h-2 w-2 rounded-full bg-rose-500" />
            {s.brecha} brecha{s.brecha === 1 ? "" : "s"}
          </span>
        </div>

        {esEscala && (
          <p className="mt-4 text-[13px] leading-relaxed text-copy">
            Responde del 1 al 5, desde una práctica inexistente (1) hasta una
            consolidada (5).
          </p>
        )}
      </div>

      <div className="mt-8 space-y-10">
        {grupos.map((grupo) => (
          <div key={grupo.subarea}>
            {limpiarSubarea(grupo.subarea) && (
              <div className="flex items-center gap-3">
                <span className="h-5 w-1 rounded-full bg-emerald-500" />
                <h2 className="font-display text-[15px] font-semibold text-ink">
                  {limpiarSubarea(grupo.subarea)}
                </h2>
              </div>
            )}
            <div className="mt-4 space-y-3">
              {grupo.preguntas.map((p) => {
                n += 1;
                return (
                  <Pregunta
                    key={p.id}
                    numero={n}
                    pregunta={p}
                    onResponder={onResponder}
                  />
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function Pregunta({
  numero,
  pregunta,
  onResponder,
}: {
  numero: number;
  pregunta: PreguntaProgreso;
  onResponder: (
    p: PreguntaProgreso,
    campos: Omit<GuardarRespuestaInput, "preguntaId">,
  ) => void;
}) {
  const metaLegal =
    pregunta.tipoRespuesta === "CUMPLIMIENTO" &&
    (pregunta.articuloLegal || pregunta.gravedad || pregunta.multaUtmMax);

  return (
    <div
      className={`rounded-2xl border p-5 transition-colors ${
        pregunta.respondida
          ? "border-emerald-200 bg-emerald-50/40"
          : "border-line bg-white"
      }`}
    >
      <div className="flex gap-3">
        <span
          className={`flex h-7 w-7 flex-none items-center justify-center rounded-lg text-[13px] font-bold tabular-nums ${
            pregunta.respondida
              ? "bg-emerald-500 text-white"
              : "bg-paper-2 text-navy-700"
          }`}
        >
          {pregunta.respondida ? (
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
            >
              <path d="M20 6 9 17l-5-5" />
            </svg>
          ) : (
            numero
          )}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-medium leading-relaxed text-ink">
            {pregunta.texto}
          </p>

          {metaLegal && (
            <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px] text-muted">
              {pregunta.articuloLegal && <span>{pregunta.articuloLegal}</span>}
              {pregunta.gravedad && <span>· {pregunta.gravedad}</span>}
              {pregunta.multaUtmMax != null && (
                <span>
                  · Multa {pregunta.multaUtmMin}–{pregunta.multaUtmMax} UTM
                </span>
              )}
            </div>
          )}

          {pregunta.nota && (
            <p className="mt-1.5 text-[12px] leading-relaxed text-muted">
              {pregunta.nota}
            </p>
          )}

          <div className="mt-4">
            <ControlPregunta
              pregunta={pregunta}
              onResponder={(campos) => onResponder(pregunta, campos)}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
