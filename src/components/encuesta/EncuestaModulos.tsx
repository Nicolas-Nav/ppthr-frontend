"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { DimensionIcon } from "@/components/brand/DimensionIcon";
import { ControlPregunta } from "@/components/encuesta/ControlPregunta";
import { GuiaTamano } from "@/components/encuesta/GuiaTamano";
import { FinalizandoOverlay } from "@/components/encuesta/FinalizandoOverlay";
import { api } from "@/lib/api";
import { metaDe, ordenDe } from "@/lib/modulos";
import { statsDe, type Stats } from "@/lib/stats";
import { limpiarTexto } from "@/lib/pregunta";
import type {
  DimensionProgreso,
  GuardarRespuestaInput,
  PreguntaBank,
  PreguntaProgreso,
  Progreso,
  Respuesta,
} from "@/types/encuesta";
import type { Diagnostico } from "@/types";

/** El valor de una respuesta como texto, para comparar contra gateValores. */
function valorComoTexto(r: Respuesta | undefined): string | null {
  if (!r) return null;
  if (r.valorEscala != null) return String(r.valorEscala);
  if (r.valorCumplimiento != null) return r.valorCumplimiento.toLowerCase();
  if (r.valorFactual != null) return r.valorFactual.toLowerCase();
  return null;
}

/**
 * ¿La pregunta es visible según su gate y las respuestas actuales? Réplica
 * exacta de la lógica del backend, pero calculada en el cliente para que abrir
 * y cerrar preguntas condicionales sea INSTANTÁNEO (sin esperar al servidor).
 */
function esVisible(
  p: PreguntaBank,
  respuestas: Record<number, Respuesta>,
): boolean {
  if (!p.preguntaCondicionId || !p.gateTipo) return true;
  const valorControl = valorComoTexto(respuestas[p.preguntaCondicionId]);
  const enValores =
    valorControl !== null &&
    p.gateValores.some((v) => v.toLowerCase() === valorControl);
  return p.gateTipo === "OCULTAR_SI" ? !enValores : enValores;
}

/**
 * Multa de preguntas de Cumplimiento Legal ocultas por un gate OCULTAR_SI
 * cuyo control (una pregunta visible respondida "No cumple") las hace
 * imposibles de cumplir (ej. sin RIOHS no se puede depositarlo) — nunca
 * aparecen en `dimension.preguntas`, pero cuentan en la exposición igual
 * que el backend (ver informes.service.ts / reportes.service.ts).
 */
function calcMultaImplicita(
  banco: PreguntaBank[],
  respuestas: Record<number, Respuesta>,
): { min: number; max: number; count: number } {
  const idsNoCumple = new Set(
    banco
      .filter((p) => respuestas[p.id]?.valorCumplimiento === "NO_CUMPLE")
      .map((p) => p.id),
  );
  let min = 0;
  let max = 0;
  let count = 0;
  for (const p of banco) {
    if (
      p.preguntaCondicionId !== null &&
      idsNoCumple.has(p.preguntaCondicionId) &&
      p.gateTipo === "OCULTAR_SI" &&
      p.gateValores.includes("no_cumple")
    ) {
      count += 1;
      min += p.multaUtmMin ?? 0;
      max += p.multaUtmMax ?? 0;
    }
  }
  return { min, max, count };
}

function estaRespondida(r: Respuesta | undefined): boolean {
  return (
    !!r &&
    (r.valorEscala != null ||
      r.valorCumplimiento != null ||
      r.valorFactual != null)
  );
}

// El Informe Ejecutivo se genera en segundo plano después de finalizar (ver
// EncuestasService.generarInformeYAvisar) — no hay forma de esperarlo desde
// el POST /finalizar sin repetir el bug del bloqueo original. En vez de eso,
// pollea el estado liviano hasta que exista o hasta un tope.
// El tope es 150s y no 80s: los 80s se calibraron con `max_tokens` en 4000,
// que cortaba el informe a la mitad; ahora son 16000 y la generación completa
// tarda más. Si igual se agota, no se pierde nada — el informe llega por
// correo al terminar y la descarga en Resultados avisa que se está preparando.
async function esperarInforme(
  token: string,
  timeoutMs = 150000,
  intervaloMs = 1500,
): Promise<void> {
  const limite = Date.now() + timeoutMs;
  while (Date.now() < limite) {
    try {
      const { listo } = await api.getConToken<{ listo: boolean }>(
        "/encuestas/diagnostico/informe-ejecutivo/estado",
        token,
      );
      if (listo) return;
    } catch {
      // sigue intentando hasta el tope
    }
    await new Promise((r) => setTimeout(r, intervaloMs));
  }
}

/**
 * Algunas preguntas del banco traen HTML incrustado (ej. una aclaración dentro
 * de un <span>). Lo separamos: la pregunta limpia por un lado y, si hay una
 * aclaración, su texto plano por otro, para renderizarla como subtítulo.
 */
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
const GUIA = "__guia__";

export function EncuestaModulos({ token }: { token: string }) {
  const router = useRouter();
  const [banco, setBanco] = useState<PreguntaBank[] | null>(null);
  const [respuestas, setRespuestas] = useState<Record<number, Respuesta>>({});
  const [empresa, setEmpresa] = useState<string | null>(null);
  const [empresaTamano, setEmpresaTamano] = useState<string | null>(null);
  const [vista, setVista] = useState<string>(RESUMEN);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [errorGuardado, setErrorGuardado] = useState<string | null>(null);
  const [finalizando, setFinalizando] = useState(false);
  const [finalizarListo, setFinalizarListo] = useState(false);
  const [resaltarId, setResaltarId] = useState<number | null>(null);
  const [menuMovilAbierto, setMenuMovilAbierto] = useState(false);
  const [utmClp, setUtmClp] = useState(UTM_CLP_REFERENCIA);

  useEffect(() => {
    let vivo = true;
    (async () => {
      try {
        const [preguntas, prog, diag, utm] = await Promise.all([
          api.get<PreguntaBank[]>(`/preguntas`),
          api.getConToken<Progreso>("/encuestas/diagnostico/progreso", token),
          api.getConToken<
            Diagnostico & { empresa?: { razonSocial: string; tamano?: string } }
          >("/encuestas/diagnostico", token),
          api
            .get<{ utmClp: number }>(`/configuracion/utm`)
            .catch(() => ({ utmClp: UTM_CLP_REFERENCIA })),
        ]);
        if (!vivo) return;
        if (diag?.estado === "COMPLETADO") {
          router.replace(`/resultados#${token}`);
          return;
        }
        // Semilla de respuestas desde el progreso (las ya respondidas).
        const mapa: Record<number, Respuesta> = {};
        prog.dimensiones.forEach((d) =>
          d.preguntas.forEach((p) => {
            if (
              p.valorEscala != null ||
              p.valorCumplimiento != null ||
              p.valorFactual != null
            ) {
              mapa[p.id] = {
                valorEscala: p.valorEscala,
                valorCumplimiento: p.valorCumplimiento,
                valorFactual: p.valorFactual,
              };
            }
          }),
        );
        setBanco(preguntas);
        setRespuestas(mapa);
        setEmpresa(diag?.empresa?.razonSocial ?? null);
        setEmpresaTamano(diag?.empresa?.tamano ?? null);
        setUtmClp(utm.utmClp);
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

  // Estructura por dimensión (ordenada) con la visibilidad de los gates
  // calculada en el cliente a partir de las respuestas actuales.
  const dimensionesOrdenadas = useMemo<DimensionProgreso[]>(() => {
    if (!banco) return [];
    const visibles = banco
      .filter((p) => esVisible(p, respuestas))
      .sort((a, b) => a.orden - b.orden);

    const porDim = new Map<string, PreguntaProgreso[]>();
    for (const p of visibles) {
      const r = respuestas[p.id];
      const pp: PreguntaProgreso = {
        ...p,
        respondida: estaRespondida(r),
        valorEscala: r?.valorEscala ?? null,
        valorCumplimiento: r?.valorCumplimiento ?? null,
        valorFactual: r?.valorFactual ?? null,
      };
      const arr = porDim.get(p.dimension) ?? [];
      arr.push(pp);
      porDim.set(p.dimension, arr);
    }

    const dims: DimensionProgreso[] = [...porDim.entries()].map(
      ([dimension, preguntas]) => {
        const totalRespondidas = preguntas.filter((p) => p.respondida).length;
        return {
          dimension,
          preguntas,
          totalPreguntas: preguntas.length,
          totalRespondidas,
          porcentajeAvance: preguntas.length
            ? Math.round((totalRespondidas / preguntas.length) * 100)
            : 0,
        };
      },
    );
    return dims.sort((a, b) => ordenDe(a.dimension) - ordenDe(b.dimension));
  }, [banco, respuestas]);

  const todasVisibles = useMemo(
    () => dimensionesOrdenadas.flatMap((d) => d.preguntas),
    [dimensionesOrdenadas],
  );
  const multaImplicita = useMemo(
    () => calcMultaImplicita(banco ?? [], respuestas),
    [banco, respuestas],
  );
  const global = useMemo(() => statsDe(todasVisibles), [todasVisibles]);
  const totalPreguntas = todasVisibles.length;
  const totalRespondidas = global.respondidas;
  const porcentaje = totalPreguntas
    ? Math.round((totalRespondidas / totalPreguntas) * 100)
    : 0;
  const completo = porcentaje === 100 && totalPreguntas > 0;

  // Primera pregunta sin responder, para "Continuar donde quedaste".
  const primeraSinResponder = (() => {
    for (const d of dimensionesOrdenadas) {
      const q = d.preguntas.find((p) => !p.respondida);
      if (q) return { dimension: d.dimension, id: q.id };
    }
    return null;
  })();
  const iniciado = totalRespondidas > 0;

  const labelInicio = !iniciado
    ? "Comenzar encuesta"
    : completo
      ? "Revisar el diagnóstico"
      : "Continuar encuesta";
  const subInicio = !iniciado
    ? "Toma unos minutos y tu avance se guarda solo."
    : completo
      ? "Revisa tus respuestas antes de finalizar."
      : "Retomas justo donde quedaste.";

  // Resalta una pregunta un momento (anillo que pulsa) para que se note al
  // llevar al usuario a ella. Se usa desde el botón del módulo y al "continuar"
  // desde el inicio.
  const resaltarTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const resaltar = useCallback((id: number) => {
    setResaltarId(id);
    if (resaltarTimer.current) clearTimeout(resaltarTimer.current);
    resaltarTimer.current = setTimeout(() => setResaltarId(null), 4600);
  }, []);
  useEffect(
    () => () => {
      if (resaltarTimer.current) clearTimeout(resaltarTimer.current);
    },
    [],
  );

  // Al cambiar de vista llevamos el scroll arriba (para empezar desde la primera
  // pregunta del módulo), o a una pregunta concreta al "continuar" (y la
  // resaltamos, ya que recién existe en el DOM tras cambiar de módulo).
  const scrollPendiente = useRef<{
    tipo: "top" | "pregunta";
    id?: number;
  } | null>(null);
  useEffect(() => {
    const p = scrollPendiente.current;
    scrollPendiente.current = null;
    if (!p) return;
    requestAnimationFrame(() => {
      if (p.tipo === "pregunta" && p.id != null) {
        document
          .getElementById(`pregunta-${p.id}`)
          ?.scrollIntoView({ block: "start" });
        resaltar(p.id);
      } else {
        window.scrollTo({ top: 0 });
      }
    });
  }, [vista, resaltar]);

  const abrirVista = useCallback((v: string) => {
    scrollPendiente.current = { tipo: "top" };
    setVista(v);
  }, []);

  // Lleva (scroll) a una pregunta del módulo actual y la resalta.
  const irAPregunta = useCallback(
    (id: number) => {
      document
        .getElementById(`pregunta-${id}`)
        ?.scrollIntoView({ block: "start", behavior: "smooth" });
      resaltar(id);
    },
    [resaltar],
  );

  const comenzarOContinuar = useCallback(() => {
    if (primeraSinResponder) {
      scrollPendiente.current = iniciado
        ? { tipo: "pregunta", id: primeraSinResponder.id }
        : { tipo: "top" };
      setVista(primeraSinResponder.dimension);
    } else {
      scrollPendiente.current = { tipo: "top" };
      setVista(dimensionesOrdenadas[0]?.dimension ?? RESUMEN);
    }
  }, [primeraSinResponder, iniciado, dimensionesOrdenadas]);

  // Guardado en segundo plano, serializado (para que los POST no se pisen y el
  // backend valide los gates en orden). La UI ya se actualizó localmente, así
  // que abrir/cerrar preguntas es instantáneo; el POST sólo persiste.
  const colaRef = useRef<Promise<void>>(Promise.resolve());
  const pendientesRef = useRef(0);

  const responder = useCallback(
    (
      pregunta: PreguntaProgreso,
      campos: Omit<GuardarRespuestaInput, "preguntaId">,
    ) => {
      setErrorGuardado(null);
      // Actualización local instantánea → recalcula los gates al toque.
      // Guarda lo que había antes para poder revertir si el POST real falla
      // (si no, la UI sigue creyendo que quedó respondida, "Finalizar" cree
      // que el diagnóstico está completo, y el backend lo rechaza con un 400
      // que no se explica solo con "Reintenta" porque nada cambió).
      let anterior: Respuesta | undefined;
      setRespuestas((prev) => {
        anterior = prev[pregunta.id];
        return {
          ...prev,
          [pregunta.id]: {
            valorEscala: campos.valorEscala ?? null,
            valorCumplimiento: campos.valorCumplimiento ?? null,
            valorFactual: campos.valorFactual ?? null,
          },
        };
      });

      pendientesRef.current += 1;
      setGuardando(true);
      colaRef.current = colaRef.current.then(async () => {
        try {
          await api.postConToken("/encuestas/diagnostico/respuestas", token, {
            preguntaId: pregunta.id,
            ...campos,
          });
        } catch {
          setRespuestas((prev) => {
            const copia = { ...prev };
            if (anterior) copia[pregunta.id] = anterior;
            else delete copia[pregunta.id];
            return copia;
          });
          setErrorGuardado(
            "No se pudo guardar una respuesta. Revisa tu conexión e inténtalo de nuevo.",
          );
        } finally {
          pendientesRef.current -= 1;
          if (pendientesRef.current === 0) setGuardando(false);
        }
      });
    },
    [token],
  );

  async function finalizar() {
    setFinalizando(true);
    setFinalizarListo(false);
    setErrorGuardado(null);
    try {
      await colaRef.current; // asegura que todas las respuestas quedaron guardadas
      await api.postConToken("/encuestas/diagnostico/finalizar", token);
      // El diagnóstico ya quedó COMPLETADO; espera (con tope) a que el
      // informe termine de generarse para que la descarga en Resultados
      // funcione al primer intento.
      await esperarInforme(token);
      setFinalizarListo(true);
      // Deja ver el "¡Listo!" del overlay antes de navegar.
      await new Promise((r) => setTimeout(r, 450));
      router.push(`/resultados#${token}`);
    } catch (e) {
      // api.ts ya extrae el mensaje real del backend (ej. "Faltan 3 preguntas
      // por responder" del 400 de completitud) — mostrarlo tal cual en vez de
      // un genérico "Reintenta" que no dice qué falta corregir.
      const mensaje =
        e instanceof Error && e.message
          ? e.message
          : "No se pudo finalizar el diagnóstico. Revisa tu conexión e inténtalo de nuevo.";
      setErrorGuardado(mensaje);
      setFinalizando(false);
      setFinalizarListo(false);
    }
  }

  if (cargando) {
    return (
      <div className="flex min-h-screen flex-1 items-center justify-center bg-paper text-muted">
        Cargando tu diagnóstico…
      </div>
    );
  }

  if (errorCarga || !banco) {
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

  const enResumen = vista === RESUMEN;
  const dimActiva = dimensionesOrdenadas.find((d) => d.dimension === vista);
  const indiceActivo = dimActiva
    ? dimensionesOrdenadas.findIndex((d) => d.dimension === dimActiva.dimension)
    : -1;
  const siguienteDim = dimensionesOrdenadas[indiceActivo + 1]?.dimension;
  const esUltimoModulo =
    indiceActivo >= 0 && indiceActivo === dimensionesOrdenadas.length - 1;

  return (
    <div className="flex min-h-screen flex-1 flex-col bg-paper">
      {/* Barra superior */}
      <header className="sticky top-0 z-30 border-b border-line bg-navy-900 text-ondark shadow-[0_1px_0_rgba(255,255,255,0.04)]">
        <div className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3 sm:gap-x-6 sm:px-6 sm:py-4">
          {/* Hamburger — solo mobile/tablet */}
          <button
            type="button"
            onClick={() => setMenuMovilAbierto(true)}
            className="flex h-9 w-9 flex-none items-center justify-center rounded-lg bg-white/10 text-ondark transition-colors hover:bg-white/20 lg:hidden"
            aria-label="Abrir menú"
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
              <path d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <Logo variant="light" height={36} />

          <div className="order-3 w-full sm:order-2 sm:w-auto sm:flex-1">
            <div className="flex items-center gap-3">
              <div className="relative h-2.5 flex-1 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-600 via-emerald-500 to-emerald-300 transition-[width] duration-700"
                  style={{ width: `${porcentaje}%` }}
                />
                {porcentaje > 0 && porcentaje < 100 && (
                  <span
                    aria-hidden
                    className="dg-shimmer pointer-events-none absolute inset-y-0 left-0 w-1/4 bg-gradient-to-r from-transparent via-white/45 to-transparent"
                  />
                )}
              </div>
            </div>
            <p className="mt-1 text-[12px] text-ondark-soft">
              {guardando ? "Guardando…" : "Guardado automático"}
            </p>
          </div>

          <button
            onClick={finalizar}
            disabled={!completo || finalizando}
            className="order-2 rounded-xl bg-emerald-500 px-6 py-2.5 text-sm font-semibold text-navy-900 shadow-sm transition-colors hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-40 sm:order-3"
          >
            {finalizando ? "Finalizando…" : "Finalizar"}
          </button>
        </div>
      </header>

      {/* Drawer mobile */}
      {menuMovilAbierto && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setMenuMovilAbierto(false)}
          />
          <div
            className="absolute inset-y-0 left-0 flex w-[280px] max-w-[85vw] flex-col overflow-y-auto bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header del drawer */}
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <Logo variant="dark" height={28} />
              <button
                type="button"
                onClick={() => setMenuMovilAbierto(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-paper-2 text-muted hover:text-ink"
                aria-label="Cerrar menú"
              >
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
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Contenido del sidebar */}
            <div className="flex-1 overflow-y-auto px-3 py-4">
              {empresa && (
                <div className="mb-4 px-1">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-emerald-700">
                    Empresa
                  </p>
                  <p className="mt-0.5 font-display text-lg font-bold leading-tight text-ink">
                    {empresa}
                  </p>
                </div>
              )}
              <nav className="flex flex-col gap-1">
                <button
                  onClick={() => {
                    abrirVista(RESUMEN);
                    setMenuMovilAbierto(false);
                  }}
                  className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors ${
                    enResumen
                      ? "border-emerald-300 bg-white shadow-sm"
                      : "border-transparent hover:bg-paper-2"
                  }`}
                >
                  <span
                    className={`flex h-8 w-8 flex-none items-center justify-center rounded-lg ${enResumen ? "bg-emerald-500 text-white" : "bg-paper-2 text-navy-700"}`}
                  >
                    <svg
                      className="h-4 w-4"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden
                    >
                      <path d="m3 10.5 9-7 9 7" />
                      <path d="M5 9.5V21h5v-6h4v6h5V9.5" />
                    </svg>
                  </span>
                  <span className="text-[13px] font-semibold text-ink">
                    Inicio
                  </span>
                </button>

                <button
                  onClick={() => {
                    abrirVista(GUIA);
                    setMenuMovilAbierto(false);
                  }}
                  className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors ${
                    vista === GUIA
                      ? "border-emerald-300 bg-white shadow-sm"
                      : "border-transparent hover:bg-paper-2"
                  }`}
                >
                  <span
                    className={`flex h-8 w-8 flex-none items-center justify-center rounded-lg ${vista === GUIA ? "bg-emerald-500 text-white" : "bg-paper-2 text-navy-700"}`}
                  >
                    <svg
                      className="h-4 w-4"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden
                    >
                      <rect x="4" y="4" width="16" height="16" rx="2" />
                      <path d="M4 9h4M4 13h4M4 17h4" />
                    </svg>
                  </span>
                  <span>
                    <span className="block text-[13px] font-semibold text-ink">
                      Guía por tamaño
                    </span>
                    <span className="block text-[11px] text-muted">
                      Buenas prácticas RR.HH.
                    </span>
                  </span>
                </button>

                <div className="my-1.5 h-px bg-line" />
                <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
                  Módulos de la encuesta
                </p>

                {dimensionesOrdenadas.map((d, i) => {
                  const meta = metaDe(d.dimension);
                  const activo = d.dimension === vista;
                  const listo = d.porcentajeAvance === 100;
                  return (
                    <button
                      key={d.dimension}
                      onClick={() => {
                        abrirVista(d.dimension);
                        setMenuMovilAbierto(false);
                      }}
                      className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors ${
                        activo
                          ? "border-emerald-300 bg-white shadow-sm"
                          : "border-transparent hover:bg-paper-2"
                      }`}
                    >
                      <span
                        className={`flex h-8 w-8 flex-none items-center justify-center rounded-lg text-[12px] font-bold tabular-nums ${activo ? "bg-emerald-500 text-white" : "bg-paper-2 text-navy-700"}`}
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
            </div>
          </div>
        </div>
      )}

      <div className="mx-auto grid w-full max-w-[1440px] flex-1 gap-8 px-4 py-6 sm:px-6 sm:py-8 lg:grid-cols-[264px_1fr]">
        {/* Sidebar — solo desktop */}
        <aside className="hidden lg:block lg:sticky lg:top-24 lg:max-h-[calc(100vh-7.5rem)] lg:overflow-y-auto">
          {empresa && (
            <div className="mb-5 px-1">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-emerald-700">
                Empresa
              </p>
              <p className="mt-0.5 font-display text-xl font-bold leading-tight text-ink">
                {empresa}
              </p>
            </div>
          )}
          <nav className="flex flex-col gap-1">
            <button
              onClick={() => abrirVista(RESUMEN)}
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
                  <path d="m3 10.5 9-7 9 7" />
                  <path d="M5 9.5V21h5v-6h4v6h5V9.5" />
                </svg>
              </span>
              <span className="text-[13px] font-semibold text-ink">Inicio</span>
            </button>

            <button
              onClick={() => abrirVista(GUIA)}
              className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors ${
                vista === GUIA
                  ? "border-emerald-300 bg-white shadow-sm"
                  : "border-transparent hover:bg-white"
              }`}
            >
              <span
                className={`flex h-9 w-9 flex-none items-center justify-center rounded-lg ${
                  vista === GUIA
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
                  <rect x="4" y="4" width="16" height="16" rx="2" />
                  <path d="M4 9h4M4 13h4M4 17h4" />
                </svg>
              </span>
              <span className="min-w-0">
                <span className="block text-[13px] font-semibold text-ink">
                  Guía por tamaño
                </span>
                <span className="block text-[11px] text-muted">
                  Buenas prácticas RR.HH.
                </span>
              </span>
            </button>

            <div className="my-1.5 h-px bg-line" />

            <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
              Módulos de la encuesta
            </p>

            {dimensionesOrdenadas.map((d, i) => {
              const meta = metaDe(d.dimension);
              const activo = d.dimension === vista;
              const listo = d.porcentajeAvance === 100;
              return (
                <button
                  key={d.dimension}
                  onClick={() => abrirVista(d.dimension)}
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
              empresa={empresa}
              global={global}
              dimensiones={dimensionesOrdenadas}
              onAbrir={abrirVista}
              onIniciar={comenzarOContinuar}
              labelInicio={labelInicio}
              subInicio={subInicio}
            />
          ) : vista === GUIA ? (
            <GuiaTamano empresa={empresa} tamano={empresaTamano} />
          ) : dimActiva ? (
            <ModuloVista
              dimension={dimActiva}
              onResponder={responder}
              esUltimo={esUltimoModulo}
              onSiguiente={() => abrirVista(siguienteDim ?? RESUMEN)}
              onIrAPendiente={irAPregunta}
              resaltarId={resaltarId}
              todoCompleto={completo}
              onFinalizar={finalizar}
              finalizando={finalizando}
              utmClp={utmClp}
              multaImplicita={multaImplicita}
            />
          ) : null}

          {errorGuardado && (
            <p className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {errorGuardado}
            </p>
          )}
        </main>
      </div>
      {finalizando && <FinalizandoOverlay listo={finalizarListo} />}
    </div>
  );
}

/* ---------------------------- Resumen (dashboard) ---------------------------- */

// Paleta de estado (heatmap cálido, sin rojo): emerald → ámbar → ámbar tostado.
// Sin tarjeta "Respondidas X/total": Patricio pidió que no se muestre en
// ninguna parte la cantidad de preguntas del diagnóstico (ago-2026). El avance
// se sigue viendo con la barra de progreso y el % de cada módulo.
const KPIS = [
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
    bg: "bg-amber-50",
    text: "text-amber-800",
    accent: "bg-amber-700",
  },
];

const iconoBase = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

const INSTRUCCIONES = [
  {
    titulo: "A tu ritmo",
    desc: "Tu avance se guarda solo. Pausa y vuelve cuando quieras.",
    icono: (
      <svg className="h-5 w-5" {...iconoBase}>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7.5V12l3 2" />
      </svg>
    ),
  },
  {
    titulo: "Con honestidad",
    desc: "No hay respuestas correctas: marca lo que refleje tu realidad.",
    icono: (
      <svg className="h-5 w-5" {...iconoBase}>
        <circle cx="12" cy="12" r="9" />
        <path d="m8.5 12.5 2.5 2.5 4.5-5.5" />
      </svg>
    ),
  },
  {
    titulo: "Se adapta a ti",
    desc: "Según lo que respondas, aparecen preguntas relacionadas.",
    icono: (
      <svg className="h-5 w-5" {...iconoBase}>
        <circle cx="6" cy="6" r="2.5" />
        <circle cx="6" cy="18" r="2.5" />
        <circle cx="18" cy="9" r="2.5" />
        <path d="M6 8.5v7M8.5 6H14a1.5 1.5 0 0 1 1.5 1.5v0" />
      </svg>
    ),
  },
  {
    titulo: "Terminas con un plan",
    desc: "Recibes tu nivel de madurez y un plan de acción priorizado.",
    icono: (
      <svg className="h-5 w-5" {...iconoBase}>
        <circle cx="12" cy="12" r="9" />
        <circle cx="12" cy="12" r="4.5" />
        <circle cx="12" cy="12" r="0.5" fill="currentColor" />
      </svg>
    ),
  },
];

function ResumenVista({
  empresa,
  global,
  dimensiones,
  onAbrir,
  onIniciar,
  labelInicio,
  subInicio,
}: {
  empresa: string | null;
  global: Stats;
  dimensiones: DimensionProgreso[];
  onAbrir: (dimension: string) => void;
  onIniciar: () => void;
  labelInicio: string;
  subInicio: string;
}) {
  return (
    <div className="space-y-8">
      {/* Hero: bienvenida + cómo funciona */}
      <section className="dg-fade-up relative overflow-hidden rounded-3xl bg-navy-900 text-ondark">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-24 -top-28 h-80 w-80 rounded-full"
          style={{
            background:
              "radial-gradient(circle, rgba(34,185,138,0.20), transparent 70%)",
          }}
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-28 -left-20 h-72 w-72 rounded-full"
          style={{
            background:
              "radial-gradient(circle, rgba(28,53,86,0.65), transparent 70%)",
          }}
        />
        <div className="relative p-8 lg:p-11">
          <p className="text-[13px] font-medium text-ondark-soft">
            Diagnóstico de madurez de RR.HH.
          </p>
          <h1 className="mt-2 max-w-none font-display text-3xl font-bold leading-[1.08] tracking-tight sm:text-[2.6rem]">
            {empresa ? (
              <>
                Empecemos, <span className="text-emerald-300">{empresa}</span>
              </>
            ) : (
              "Empecemos tu diagnóstico"
            )}
          </h1>
          <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-ondark-soft">
            Vas a evaluar 8 áreas de tu gestión de personas. No necesitas
            prepararte: responde según cómo funciona tu empresa hoy.
          </p>

          <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {INSTRUCCIONES.map((it, i) => (
              <div
                key={it.titulo}
                className="dg-fade-up rounded-2xl border border-white/10 bg-white/[0.04] p-4 transition-colors hover:border-emerald-400/30"
                style={{ animationDelay: `${0.12 + i * 0.08}s` }}
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-300">
                  {it.icono}
                </span>
                <p className="mt-3 text-[14px] font-semibold text-ondark">
                  {it.titulo}
                </p>
                <p className="mt-1 text-[12.5px] leading-snug text-ondark-soft">
                  {it.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA principal: comenzar / continuar la encuesta */}
      <button
        onClick={onIniciar}
        className="dg-fade-up group flex w-full items-center justify-between gap-4 rounded-2xl bg-emerald-600 px-6 py-5 text-left text-white shadow-[0_12px_32px_rgba(15,145,104,0.28)] transition-colors hover:bg-emerald-500"
      >
        <span className="min-w-0">
          <span className="block font-display text-lg font-bold sm:text-xl">
            {labelInicio}
          </span>
          <span className="mt-0.5 block text-[13px] text-emerald-50/90">
            {subInicio}
          </span>
        </span>
        <span className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-white/15 transition-transform group-hover:translate-x-1">
          <svg
            className="h-5 w-5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </span>
      </button>

      {/* Avance */}
      <div>
        <h2 className="font-display text-lg font-bold text-ink">Tu avance</h2>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {KPIS.map((k, i) => {
            const valor = global[k.key];
            return (
              <div
                key={k.key}
                className={`dg-fade-up rounded-2xl border border-line p-4 ${k.bg}`}
                style={{ animationDelay: `${i * 0.06}s` }}
              >
                <span className={`block h-1 w-8 rounded-full ${k.accent}`} />
                <p className="mt-3 text-[13px] font-semibold text-muted">
                  {k.label}
                </p>
                <p
                  className={`mt-0.5 font-display text-3xl font-bold tabular-nums ${k.text}`}
                >
                  {valor}
                </p>
                <p className="mt-0.5 text-[12px] text-muted">{k.sub}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Áreas del diagnóstico */}
      <div>
        <h2 className="font-display text-lg font-bold text-ink">Las 8 áreas</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {dimensiones.map((d, i) => (
            <ModuloCard
              key={d.dimension}
              dimension={d}
              delay={i * 0.05}
              onAbrir={onAbrir}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function ModuloCard({
  dimension,
  delay,
  onAbrir,
}: {
  dimension: DimensionProgreso;
  delay: number;
  onAbrir: (dimension: string) => void;
}) {
  const meta = metaDe(dimension.dimension);
  const s = statsDe(dimension.preguntas);
  const listo = dimension.porcentajeAvance === 100;
  return (
    <button
      onClick={() => onAbrir(dimension.dimension)}
      style={{ animationDelay: `${delay}s` }}
      className="dg-fade-up group flex flex-col rounded-2xl border border-line bg-white p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-[0_14px_34px_rgba(12,26,51,0.08)]"
    >
      <div className="flex items-center gap-3">
        <span
          className={`flex h-11 w-11 flex-none items-center justify-center rounded-xl transition-colors ${
            listo
              ? "bg-emerald-500 text-white"
              : "bg-emerald-500/10 text-emerald-700 group-hover:bg-emerald-500/20"
          }`}
        >
          <DimensionIcon slug={meta.slug} className="h-6 w-6" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-[15px] font-semibold text-ink">
            {meta.nombre}
          </p>
        </div>
      </div>

      <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-paper-2">
        <div
          className="h-full rounded-full bg-gradient-to-r from-emerald-600 to-emerald-400 transition-[width] duration-500"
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
        <span className="flex items-center gap-1.5 text-amber-800">
          <span className="h-2 w-2 rounded-full bg-amber-700" />
          {s.brecha} brecha{s.brecha === 1 ? "" : "s"}
        </span>
      </div>
    </button>
  );
}

/* ------------------------------ Vista de módulo ------------------------------ */

// Valor UTM de respaldo si /configuracion/utm no responde (ver
// ConfiguracionService en el backend, que consulta mindicador.cl en vivo).
const UTM_CLP_REFERENCIA = 71649;

/** Formatea a pesos redondeando al millar, igual que fmtCLP() del HTML. */
function fmtCLP(n: number): string {
  return "$" + (Math.round(n / 1000) * 1000).toLocaleString("es-CL");
}

/**
 * Suma la exposición a multa de las preguntas legales respondidas "No cumple",
 * fiel a dtMultaTotal() del HTML original: acumula el rango min–max en UTM ×
 * valor UTM. Los ítems de monto variable (sin rango en la BD) se cuentan pero
 * no se suman, y activan el indicador "+".
 */
function calcMultaExposicion(preguntas: PreguntaProgreso[], utmClp: number) {
  let min = 0;
  let max = 0;
  let count = 0;
  let variable = false;
  for (const p of preguntas) {
    // PARCIAL expone a multa igual que NO_CUMPLE: la obligación le aplica a
    // la empresa y está a medias. NA no, porque no le aplica.
    if (
      p.valorCumplimiento !== "NO_CUMPLE" &&
      p.valorCumplimiento !== "PARCIAL"
    )
      continue;
    count += 1;
    if (p.multaUtmMin == null || p.multaUtmMax == null) {
      variable = true;
      continue;
    }
    min += p.multaUtmMin * utmClp;
    max += p.multaUtmMax * utmClp;
  }
  return { min, max, count, variable };
}

/**
 * Contador en vivo de exposición a multa para la dimensión de Cumplimiento
 * Legal. Sube/baja a medida que se marca "No cumple", igual que el bloque de
 * multa del HTML original.
 */
function MultaExposicion({
  preguntas,
  utmClp,
  implicita,
}: {
  preguntas: PreguntaProgreso[];
  utmClp: number;
  implicita: { min: number; max: number; count: number };
}) {
  const base = calcMultaExposicion(preguntas, utmClp);
  const min = base.min + implicita.min * utmClp;
  const max = base.max + implicita.max * utmClp;
  const count = base.count + implicita.count;
  const variable = base.variable;

  if (count === 0) {
    return (
      <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 shadow-sm">
        <span className="flex-none text-emerald-600" aria-hidden>
          <svg
            className="h-6 w-6"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 3l7 3v5c0 4.5-3 7.6-7 9-4-1.4-7-4.5-7-9V6l7-3z" />
            <path d="m9 12 2 2 4-4" />
          </svg>
        </span>
        <div>
          <p className="font-display text-[14px] font-semibold text-emerald-800">
            Sin multas marcadas todavía
          </p>
          <p className="mt-0.5 text-[12.5px] leading-relaxed text-emerald-700">
            Marca <strong>No cumple</strong> en los incumplimientos y aquí verás
            el total estimado de multa al que te expones.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 shadow-sm">
      <div className="flex items-center gap-2 text-[12.5px] font-semibold text-amber-700">
        <span className="flex-none" aria-hidden>
          <svg
            className="h-[18px] w-[18px]"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
            <path d="M12 9v4" />
            <path d="M12 17h.01" />
          </svg>
        </span>
        Multa total estimada a la que te expones
      </div>
      <div
        key={`${min}-${max}`}
        className="dg-pop mt-1 font-display text-2xl font-bold tabular-nums text-amber-900"
      >
        {fmtCLP(min)} – {fmtCLP(max)}
        {variable && " +"}
      </div>
      <p className="mt-2 text-[12px] leading-relaxed text-amber-800/90">
        Suma de los <strong>{count}</strong> incumplimiento
        {count === 1 ? "" : "s"} marcado{count === 1 ? "" : "s"} con &ldquo;No
        cumple&rdquo;.{" "}
        {variable &&
          "Incluye ítem(es) de monto variable (reincidencia) no sumados. "}
        Referencia UTM {fmtCLP(utmClp)}. <strong>Importante:</strong> varias
        multas se aplican por cada trabajador afectado, por lo que el monto real
        puede ser bastante mayor.
      </p>
    </div>
  );
}

function ModuloVista({
  dimension,
  onResponder,
  onSiguiente,
  onIrAPendiente,
  esUltimo,
  resaltarId,
  todoCompleto,
  onFinalizar,
  finalizando,
  utmClp,
  multaImplicita,
}: {
  dimension: DimensionProgreso;
  onResponder: (
    p: PreguntaProgreso,
    campos: Omit<GuardarRespuestaInput, "preguntaId">,
  ) => void;
  onSiguiente: () => void;
  onIrAPendiente: (id: number) => void;
  esUltimo: boolean;
  resaltarId: number | null;
  todoCompleto: boolean;
  onFinalizar: () => void;
  finalizando: boolean;
  utmClp: number;
  multaImplicita: { min: number; max: number; count: number };
}) {
  const meta = metaDe(dimension.dimension);
  const grupos = agruparPorSubarea(dimension.preguntas);
  const s = statsDe(dimension.preguntas);
  const esEscala = dimension.preguntas[0]?.tipoRespuesta === "ESCALA_1_5";
  // El botón siempre está habilitado: si el módulo está completo avanza, y si
  // falta alguna pregunta, lleva (scroll) a la primera sin responder.
  const moduloCompleto = dimension.porcentajeAvance === 100;
  const primeraSinResponder = dimension.preguntas.find((p) => !p.respondida);
  // En el último módulo, si además TODA la encuesta está completa, el botón
  // finaliza el diagnóstico ahí mismo.
  const puedeFinalizar = esUltimo && moduloCompleto && todoCompleto;

  return (
    <section>
      <div
        key={dimension.dimension}
        className="dg-fade-up relative overflow-hidden rounded-2xl border border-line bg-white p-6"
      >
        <div
          aria-hidden
          className="pointer-events-none absolute -right-8 -top-10 h-40 w-40 rounded-full"
          style={{
            background:
              "radial-gradient(circle, rgba(20,164,122,0.10), transparent 70%)",
          }}
        />
        <div className="relative flex items-start gap-4">
          <span className="flex h-12 w-12 flex-none items-center justify-center rounded-xl bg-gradient-to-br from-emerald-600 to-emerald-400 text-white shadow-sm">
            <DimensionIcon slug={meta.slug} className="h-6 w-6" />
          </span>
          <div className="flex-1">
            <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
              {meta.nombre}
            </h1>
          </div>
        </div>

        <div className="relative mt-5 flex flex-wrap gap-x-6 gap-y-2 border-t border-line pt-4 text-[13px] font-medium">
          <span className="flex items-center gap-1.5 text-emerald-700">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            {s.maduro} maduro
          </span>
          <span className="flex items-center gap-1.5 text-amber-600">
            <span className="h-2 w-2 rounded-full bg-amber-500" />
            {s.parcial} parcial
          </span>
          <span className="flex items-center gap-1.5 text-amber-800">
            <span className="h-2 w-2 rounded-full bg-amber-700" />
            {s.brecha} brecha{s.brecha === 1 ? "" : "s"}
          </span>
        </div>

        {esEscala && (
          <p className="mt-4 text-[13px] leading-relaxed text-copy">
            Responde según qué tan consolidada está cada práctica en tu empresa.
          </p>
        )}
      </div>

      {meta.slug === "cumplimiento" && (
        <div className="sticky top-24 z-20 mt-6">
          <MultaExposicion
            preguntas={dimension.preguntas}
            utmClp={utmClp}
            implicita={multaImplicita}
          />
        </div>
      )}

      <div className="mt-8 space-y-10">
        {grupos.map((grupo, gi) => {
          // Numeración corrida entre grupos, sin mutar en render: el offset es
          // la suma de preguntas de los grupos anteriores.
          const offset = grupos
            .slice(0, gi)
            .reduce((acc, g) => acc + g.preguntas.length, 0);
          return (
            <div key={grupo.preguntas[0].id}>
              {limpiarSubarea(grupo.subarea) && (
                <div className="flex items-center gap-3">
                  <span className="h-5 w-1 rounded-full bg-emerald-500" />
                  <h2 className="font-display text-[15px] font-semibold text-ink">
                    {limpiarSubarea(grupo.subarea)}
                  </h2>
                </div>
              )}
              <div className="mt-4 space-y-3">
                {grupo.preguntas.map((p, pi) => (
                  <Pregunta
                    key={p.id}
                    numero={offset + pi + 1}
                    pregunta={p}
                    onResponder={onResponder}
                    resaltar={resaltarId === p.id}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Navegación: siempre habilitado. Si falta responder, lleva a la
          primera pregunta pendiente; si está completo, avanza de módulo. */}
      <div className="mt-10 flex flex-col items-end gap-2 border-t border-line pt-6">
        <button
          type="button"
          disabled={finalizando}
          onClick={() => {
            if (!moduloCompleto && primeraSinResponder) {
              onIrAPendiente(primeraSinResponder.id);
            } else if (puedeFinalizar) {
              onFinalizar();
            } else {
              onSiguiente();
            }
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {!moduloCompleto
            ? "Ir a la pregunta pendiente"
            : puedeFinalizar
              ? finalizando
                ? "Finalizando…"
                : "Finalizar diagnóstico"
              : esUltimo
                ? "Revisar y finalizar"
                : "Siguiente módulo"}
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            {!moduloCompleto ? (
              <path d="M12 19V5M5 12l7-7 7 7" />
            ) : puedeFinalizar ? (
              <path d="M20 6 9 17l-5-5" />
            ) : (
              <path d="M5 12h14M13 6l6 6-6 6" />
            )}
          </svg>
        </button>
      </div>
    </section>
  );
}

function Pregunta({
  numero,
  pregunta,
  onResponder,
  resaltar,
}: {
  numero: number;
  pregunta: PreguntaProgreso;
  onResponder: (
    p: PreguntaProgreso,
    campos: Omit<GuardarRespuestaInput, "preguntaId">,
  ) => void;
  resaltar: boolean;
}) {
  const metaLegal =
    pregunta.tipoRespuesta === "CUMPLIMIENTO" &&
    (pregunta.articuloLegal || pregunta.gravedad || pregunta.multaUtmMax);
  const { pregunta: textoLimpio, extra } = limpiarTexto(pregunta.texto);

  return (
    <div
      id={`pregunta-${pregunta.id}`}
      className={`scroll-mt-24 rounded-2xl border p-5 transition-colors ${
        resaltar
          ? "border-emerald-400 bg-white dg-resaltar"
          : pregunta.respondida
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
          {numero}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className="text-[15px] font-medium leading-relaxed text-ink">
              {textoLimpio}
            </p>
            {pregunta.respondida && (
              <span
                className="mt-0.5 flex-none text-emerald-500"
                aria-label="Respondida"
              >
                <svg
                  className="h-5 w-5"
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
              </span>
            )}
          </div>

          {extra && (
            <p className="mt-1.5 text-[12px] leading-relaxed text-muted">
              {extra}
            </p>
          )}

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
