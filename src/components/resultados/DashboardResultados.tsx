"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Logo } from "@/components/brand/Logo";
import { RadarDiagnostico } from "@/components/brand/RadarDiagnostico";
import { DimensionIcon } from "@/components/brand/DimensionIcon";
import { GuiaTamano } from "@/components/encuesta/GuiaTamano";
import { api } from "@/lib/api";
import { descargarArchivo } from "@/lib/descargarArchivo";
import { useToast } from "@/components/ui/Toast";
import { metaDe, ordenDe } from "@/lib/modulos";
import { limpiarTexto } from "@/lib/pregunta";
import type { Dimension } from "@/lib/dimensiones";
import type { Progreso, PreguntaProgreso } from "@/types/encuesta";

// ── Niveles de madurez (HRBP), textos exactos del HTML original ──────────────
interface Nivel {
  num: string;
  label: string;
  min: number;
  max: number;
  desc: string;
  escalar: string;
}

const NIVELES: Nivel[] = [
  {
    num: "01",
    label: "Inicial",
    min: 0,
    max: 20,
    desc: "La gestión es reactiva e informal. Predomina la improvisación: no hay procesos ni definiciones estratégicas documentadas.",
    escalar:
      "Empieza por lo básico: documentar misión, estructura y los procesos críticos. Formaliza el cumplimiento legal.",
  },
  {
    num: "02",
    label: "Básico",
    min: 21,
    max: 40,
    desc: "Existen algunas prácticas, pero aisladas y poco sistemáticas. Se reconoce la necesidad de ordenar, sin un modelo claro.",
    escalar:
      "Estandariza procesos, define políticas y comienza a medir. Da consistencia a lo que ya haces.",
  },
  {
    num: "03",
    label: "Intermedio",
    min: 41,
    max: 60,
    desc: "Hay procesos definidos y aplicados en las áreas clave. La gestión es ordenada, aunque todavía no está plenamente integrada.",
    escalar:
      "Integra las áreas entre sí, alinea con la estrategia y profundiza en indicadores de gestión.",
  },
  {
    num: "04",
    label: "Avanzado",
    min: 61,
    max: 80,
    desc: "La gestión es sistemática, medida y alineada al negocio. Se toman decisiones basadas en datos y se gestiona el talento.",
    escalar:
      "Optimiza con analítica avanzada, benchmarking y mejora continua. Anticipa en vez de reaccionar.",
  },
  {
    num: "05",
    label: "Estratégico",
    min: 81,
    max: 100,
    desc: "La organización opera como un sistema maduro: la gestión de personas es socia del negocio y motor de su estrategia.",
    escalar:
      "Sostén la excelencia: innovación, cultura de alto desempeño y rol de RR.HH. como arquitecto organizacional.",
  },
];

// Colores de cada nivel, iguales a renderPyramidSVG() del HTML original.
const COLORES_NIVEL = ["#ef4444", "#f59e0b", "#3b82f6", "#06b6d4", "#00C896"];

function nivelDe(pct: number): number {
  for (let i = 0; i < NIVELES.length; i++) {
    if (pct >= NIVELES[i].min && pct <= NIVELES[i].max) return i;
  }
  return pct < 21 ? 0 : 4;
}

// Valor UTM de respaldo si /configuracion/utm no responde (ver
// ConfiguracionService en el backend, que consulta mindicador.cl en vivo).
const UTM_CLP_REFERENCIA = 71649;
function fmtCLP(n: number): string {
  return "$" + (Math.round(n / 1000) * 1000).toLocaleString("es-CL");
}

// Exposición a multa en resultados (dtMultaTotal): suma multaUtmMin–Max de las
// legales respondidas "No cumple" × UTM; las de monto variable van como "+".
// Incluye `multaImplicita`: preguntas ocultas por un gate porque su control
// quedó en "No cumple" (ej. sin RIOHS no se puede depositarlo) — el backend
// ya las suma (ver EncuestasService.obtenerProgreso), nunca aparecen en
// `dimensiones` porque no llegaron a responderse.
function calcMulta(progreso: Progreso, utmClp: number) {
  let min = 0;
  let max = 0;
  let count = 0;
  let variable = false;
  for (const d of progreso.dimensiones) {
    for (const p of d.preguntas) {
      // PARCIAL expone a multa igual que NO_CUMPLE (la obligación aplica y
      // está a medias); NA no, porque no le aplica a esta empresa.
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
  }
  min += progreso.multaImplicita.min * utmClp;
  max += progreso.multaImplicita.max * utmClp;
  return { min, max, count, variable };
}

// ── Semáforo por %, igual que col()/heat del HTML ────────────────────────────
type Semaforo = {
  texto: string;
  barra: string;
  chipBg: string;
  chipTxt: string;
};
function semaforo(pct: number): Semaforo {
  if (pct >= 70)
    return {
      texto: "text-emerald-700",
      barra: "bg-emerald-500",
      chipBg: "bg-emerald-50",
      chipTxt: "text-emerald-700",
    };
  if (pct >= 40)
    return {
      texto: "text-amber-600",
      barra: "bg-amber-500",
      chipBg: "bg-amber-50",
      chipTxt: "text-amber-700",
    };
  return {
    texto: "text-rose-600",
    barra: "bg-rose-500",
    chipBg: "bg-rose-50",
    chipTxt: "text-rose-700",
  };
}

// ── Nivel esperado por tamaño (catExpectCode / expectMeta del HTML) ──────────
// Tramo de tamaño → índice 0-3 (micro, pequeña, mediana, grande).
function tramoDe(tamano: string | null): number {
  const t = (tamano ?? "").toLowerCase();
  if (t.includes("micro")) return 0;
  if (t.includes("pequeñ") || t.includes("pequen")) return 1;
  if (t.includes("median")) return 2;
  if (
    t.includes("grande") ||
    t.includes("corporativ") ||
    t.includes("enterprise")
  )
    return 3;
  return 1; // por defecto, pyme
}

type CodigoEsperado = "L" | "E" | "R" | "O";
function codigoEsperado(
  slug: Dimension["slug"],
  tramo: number,
): CodigoEsperado {
  if (slug === "cumplimiento") return "L";
  const fila: CodigoEsperado[] =
    slug === "cuadro"
      ? ["O", "O", "R", "E"]
      : slug === "politicas"
        ? ["R", "R", "E", "E"]
        : ["O", "R", "E", "E"];
  return fila[tramo] ?? "E";
}

const META_ESPERADO: Record<
  CodigoEsperado,
  { short: string; chip: string; nota: string }
> = {
  L: {
    short: "Legal",
    chip: "bg-rose-100 text-rose-700",
    nota: "Exigible para toda empresa, sin importar el tamaño.",
  },
  E: {
    short: "Esencial",
    chip: "bg-emerald-100 text-emerald-700",
    nota: "Se espera a tu tamaño: las brechas aquí son prioritarias.",
  },
  R: {
    short: "Recomendable",
    chip: "bg-amber-100 text-amber-700",
    nota: "Oportunidad de mejora, no crítica para tu tamaño.",
  },
  O: {
    short: "Opcional",
    chip: "bg-paper-2 text-muted",
    nota: "No prioritario a tu tamaño; relevante al crecer.",
  },
};

// Fortalezas (respuestas altas) y puntos a mejorar (bajas) de una dimensión,
// igual que toggleCatDetail del HTML. Excluye FACTUAL (no puntúan).
function fortMej(preguntas: PreguntaProgreso[]) {
  const forts: string[] = [];
  const mejs: string[] = [];
  for (const p of preguntas) {
    if (p.tipoRespuesta === "FACTUAL" || !p.respondida) continue;
    let alta = false;
    let baja = false;
    // NA queda fuera de las dos listas a propósito: no penaliza (suma como
    // cumple en el %), pero tampoco es un logro que mostrar como fortaleza
    // ("no tiene teletrabajo" no es un mérito). PARCIAL sí es punto a mejorar.
    if (p.valorCumplimiento === "CUMPLE") alta = true;
    else if (
      p.valorCumplimiento === "NO_CUMPLE" ||
      p.valorCumplimiento === "PARCIAL"
    )
      baja = true;
    else if (p.valorEscala != null) {
      alta = p.valorEscala >= 4;
      baja = p.valorEscala <= 2;
    }
    if (alta) forts.push(limpiarTexto(p.texto).pregunta);
    else if (baja) mejs.push(limpiarTexto(p.texto).pregunta);
  }
  return { forts, mejs };
}

// ── Tipos de la respuesta del backend (GET /encuestas/diagnostico) ──────────
interface DimensionResultadoApi {
  dimension: string;
  porcentaje: string | number;
  nivel: number;
}
interface DiagnosticoResultadoApi {
  id: number;
  empresaId: number;
  estado: "FORMULARIO" | "INICIADO" | "COMPLETADO";
  madurezGlobalPct: string | number | null;
  nivelGlobal: number | null;
  empresa: { razonSocial: string; tamano: string } | null;
  dimensionResultados: DimensionResultadoApi[];
}

// ── Chips (implementados / en desarrollo / brechas), igual que globalScore ───
// escala: v>=4 implementado, ==3 en desarrollo, <=2 brecha. legal: CUMPLE /
// NO_CUMPLE. Las FACTUAL no puntúan (nunca traen valorEscala/valorCumplimiento).
function contarChips(preguntas: PreguntaProgreso[]) {
  let si = 0;
  let par = 0;
  let no = 0;
  for (const p of preguntas) {
    // NA cuenta como cumple (no le aplica a la empresa, no penaliza) y
    // PARCIAL como brecha, igual que en el % que calcula el backend.
    if (p.valorCumplimiento === "CUMPLE" || p.valorCumplimiento === "NA")
      si += 1;
    else if (
      p.valorCumplimiento === "NO_CUMPLE" ||
      p.valorCumplimiento === "PARCIAL"
    )
      no += 1;
    else if (p.valorEscala != null) {
      if (p.valorEscala >= 4) si += 1;
      else if (p.valorEscala === 3) par += 1;
      else no += 1;
    }
  }
  return { si, par, no };
}

// ── Top brechas, igual que el HTML: legal NO_CUMPLE = Crítico; escala <=2 con
// prioridad 1=Crítico, 2=Alto, resto Medio. Ordenadas por prioridad, top 8. ──
type Prioridad = "Crítico" | "Alto" | "Medio";
const PRIO_ORDEN: Record<Prioridad, number> = { Crítico: 0, Alto: 1, Medio: 2 };
interface Brecha {
  texto: string;
  dimension: string;
  slug: ReturnType<typeof metaDe>["slug"];
  prioridad: Prioridad;
}

function topBrechas(dimensiones: Progreso["dimensiones"]): Brecha[] {
  const brechas: Brecha[] = [];
  for (const d of dimensiones) {
    const meta = metaDe(d.dimension);
    for (const p of d.preguntas) {
      let prioridad: Prioridad | null = null;
      if (
        p.valorCumplimiento === "NO_CUMPLE" ||
        p.valorCumplimiento === "PARCIAL"
      )
        prioridad = "Crítico";
      else if (p.valorEscala != null && p.valorEscala <= 2)
        prioridad =
          p.valorEscala === 1
            ? "Crítico"
            : p.valorEscala === 2
              ? "Alto"
              : "Medio";
      if (!prioridad) continue;
      brechas.push({
        texto: limpiarTexto(p.texto).pregunta,
        dimension: meta.nombre,
        slug: meta.slug,
        prioridad,
      });
    }
  }
  brechas.sort((a, b) => PRIO_ORDEN[a.prioridad] - PRIO_ORDEN[b.prioridad]);
  return brechas.slice(0, 8);
}

const prioColor: Record<Prioridad, Semaforo> = {
  Crítico: semaforo(0),
  Alto: semaforo(40),
  Medio: semaforo(55),
};

export function DashboardResultados({
  diagnosticoId,
  embebido = false,
}: {
  diagnosticoId: string;
  // `embebido`: se muestra dentro de la Suite (sin la barra superior pública ni
  // el sidebar de categorías; la Suite ya tiene su propia topbar y menús).
  embebido?: boolean;
}) {
  const router = useRouter();
  const toast = useToast();
  const [diag, setDiag] = useState<DiagnosticoResultadoApi | null>(null);
  const [progreso, setProgreso] = useState<Progreso | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Cada servicio recuerda su confirmación por separado: pedir uno no borra el
  // mensaje del otro (un cliente puede solicitar ambos).
  const [solicitados, setSolicitados] = useState<
    Set<"plan" | "acompanamiento">
  >(new Set());
  const [catAbiertas, setCatAbiertas] = useState<Set<string>>(new Set());
  const [catMenuAbierto, setCatMenuAbierto] = useState(true);
  // Vista "Guía por tamaño" dentro de la misma página (como en la encuesta).
  const [vistaGuia, setVistaGuia] = useState(false);
  const [reiniciando, setReiniciando] = useState(false);
  const [descargandoInforme, setDescargandoInforme] = useState(false);
  const [enviandoSolicitud, setEnviandoSolicitud] = useState<
    null | "plan" | "acompanamiento"
  >(null);
  const [errorSolicitud, setErrorSolicitud] = useState<
    null | "plan" | "acompanamiento"
  >(null);
  const [utmClp, setUtmClp] = useState(UTM_CLP_REFERENCIA);

  // Registra la solicitud en el sistema (queda en "Solicitado" y le avisa al
  // admin por correo). El monto lo fija el backend; acá solo va el tipo.
  const solicitar = useCallback(
    async (tipo: "plan" | "acompanamiento") => {
      setEnviandoSolicitud(tipo);
      setErrorSolicitud(null);
      try {
        await api.post("/solicitudes/publica", {
          token: diagnosticoId,
          tipoServicio: tipo === "plan" ? "PLAN_ACCION" : "ACOMPANAMIENTO",
        });
        setSolicitados((prev) => new Set(prev).add(tipo));
        toast.exito(
          tipo === "plan"
            ? "Solicitud enviada. Te contactaremos para coordinar tu Plan de acción."
            : "Solicitud enviada. Te contactaremos para coordinar el Acompañamiento.",
        );
      } catch {
        setErrorSolicitud(tipo);
        toast.error("No pudimos registrar tu solicitud. Intenta de nuevo.");
      } finally {
        setEnviandoSolicitud(null);
      }
    },
    [diagnosticoId, toast],
  );

  useEffect(() => {
    let vivo = true;
    (async () => {
      try {
        // Dentro de la Suite el cliente lee sus resultados CON SESIÓN, no con
        // el token del correo (H-05). Así el enlace público puede revocarse al
        // convertir en ClienteSuite sin dejarlo sin sus datos — que es
        // exactamente lo que se rompió en producción el 15-08.
        const [d, prog, utm] = await Promise.all([
          embebido
            ? api.get<DiagnosticoResultadoApi>("/encuestas/mio")
            : api.getConToken<DiagnosticoResultadoApi>(
                "/encuestas/diagnostico",
                diagnosticoId,
              ),
          embebido
            ? api.get<Progreso>("/encuestas/mio/progreso")
            : api.getConToken<Progreso>(
                "/encuestas/diagnostico/progreso",
                diagnosticoId,
              ),
          api
            .get<{ utmClp: number }>(`/configuracion/utm`)
            .catch(() => ({ utmClp: UTM_CLP_REFERENCIA })),
        ]);
        if (!vivo) return;
        if (d.estado !== "COMPLETADO") {
          router.replace(`/encuesta#${diagnosticoId}`);
          return;
        }
        setDiag(d);
        setProgreso(prog);
        setUtmClp(utm.utmClp);
      } catch {
        if (vivo) setError("No pudimos cargar tus resultados.");
      } finally {
        if (vivo) setCargando(false);
      }
    })();
    return () => {
      vivo = false;
    };
  }, [diagnosticoId, router]);

  const irA = useCallback((id: string) => {
    if (id === "top") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  }, []);

  // Desde el sidebar: sale de la guía (si estaba), abre esa categoría y hace
  // scroll a su tarjeta (en el frame siguiente, ya renderizados los resultados).
  const irACategoria = useCallback((dimension: string, slug: string) => {
    setVistaGuia(false);
    setCatAbiertas((prev) => new Set(prev).add(dimension));
    requestAnimationFrame(() => {
      document
        .getElementById(`cat-${slug}`)
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }, []);

  // Descarga el Informe Ejecutivo (PDF) desde el endpoint público por token.
  const descargarInforme = async () => {
    setDescargandoInforme(true);
    try {
      await descargarArchivo(
        "/encuestas/diagnostico/informe-ejecutivo",
        "Informe_Ejecutivo.pdf",
        "GET",
        diagnosticoId,
      );
    } catch {
      toast.error(
        "Tu Informe Ejecutivo aún se está preparando. Reintenta en un momento o revisa tu correo.",
      );
    } finally {
      setDescargandoInforme(false);
    }
  };

  // Rehacer el diagnóstico para la MISMA empresa: crea uno nuevo (en blanco) y
  // lleva a la encuesta, para volver a medir el avance.
  const nuevoDiagnostico = useCallback(async () => {
    if (!diag) return;
    setReiniciando(true);
    try {
      // Autorizado por el token del diagnóstico actual (esta página es pública
      // y no hay sesión): el backend saca de ahí la empresa, sin recibir un id
      // que se pueda cambiar por el de otra.
      const nuevo = await api.postConToken<{ tokenContinuacion: string }>(
        "/encuestas/diagnostico/rehacer",
        diagnosticoId,
      );
      router.push(`/encuesta#${nuevo.tokenContinuacion}`);
    } catch {
      setReiniciando(false);
    }
  }, [diag, diagnosticoId, router]);

  if (cargando) {
    return embebido ? (
      <p className="dg-fade-up py-10 text-sm text-muted">
        Cargando tus resultados…
      </p>
    ) : (
      <main className="flex min-h-screen items-center justify-center bg-paper">
        <p className="dg-fade-up text-sm text-muted">
          Cargando tus resultados…
        </p>
      </main>
    );
  }

  if (error || !diag || !progreso) {
    return embebido ? (
      <p className="py-10 text-sm text-rose-600">
        {error ?? "No pudimos cargar tus resultados."}
      </p>
    ) : (
      <main className="flex min-h-screen items-center justify-center bg-paper px-6">
        <p className="text-sm text-rose-600">
          {error ?? "No pudimos cargar tus resultados."}
        </p>
      </main>
    );
  }

  const pct = Math.round(Number(diag.madurezGlobalPct ?? 0));
  const iNivel = nivelDe(pct);
  const nivel = NIVELES[iNivel];
  const sem = semaforo(pct);
  const chips = contarChips(progreso.dimensiones.flatMap((d) => d.preguntas));
  const brechas = topBrechas(progreso.dimensiones);
  const dims = [...diag.dimensionResultados]
    .map((d) => ({
      meta: metaDe(d.dimension),
      pct: Math.round(Number(d.porcentaje)),
    }))
    .sort((a, b) => ordenDe(a.meta.dimension) - ordenDe(b.meta.dimension));

  // Categorías con nivel esperado por tamaño (para el chip y el drill-down).
  const tramo = tramoDe(diag.empresa?.tamano ?? null);
  const pctPorDimension = new Map(
    diag.dimensionResultados.map((r) => [
      r.dimension,
      Math.round(Number(r.porcentaje)),
    ]),
  );
  const categorias = progreso.dimensiones
    .map((d) => {
      const meta = metaDe(d.dimension);
      return {
        meta,
        pct: pctPorDimension.get(d.dimension) ?? 0,
        code: codigoEsperado(meta.slug, tramo),
        preguntas: d.preguntas,
      };
    })
    .sort((a, b) => ordenDe(a.meta.dimension) - ordenDe(b.meta.dimension));

  // Exposición a multa (legal) y Fortalezas/Brechas por dimensión (buildFortBrechas)
  const multa = calcMulta(progreso, utmClp);
  const porPct = [...dims].sort((a, b) => b.pct - a.pct);
  let fortalezas = porPct.filter((d) => d.pct >= 60).slice(0, 4);
  if (fortalezas.length === 0) fortalezas = porPct.slice(0, 3);
  let brechasDim = porPct
    .filter((d) => d.pct < 40)
    .sort((a, b) => a.pct - b.pct)
    .slice(0, 4);
  if (brechasDim.length === 0) brechasDim = [...porPct].reverse().slice(0, 3);

  // dona: r=34 → circunferencia, offset según %
  const R = 34;
  const CIRC = 2 * Math.PI * R;
  const dashOffset = CIRC * (1 - pct / 100);

  return (
    <div className={embebido ? "" : "flex min-h-screen flex-col bg-paper"}>
      {/* Barra superior estilo encuesta — 100 % completado. Oculta al embeber
          en la Suite (que ya tiene su propia topbar). */}
      {!embebido && (
        <header className="sticky top-0 z-30 border-b border-line bg-navy-900 text-ondark shadow-[0_1px_0_rgba(255,255,255,0.04)]">
          <div className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center gap-x-6 gap-y-3 px-6 py-4">
            <Logo variant="light" height={40} />
            <div className="order-3 w-full sm:order-2 sm:w-auto sm:flex-1">
              <div className="flex items-center gap-3">
                <div className="relative h-2.5 flex-1 overflow-hidden rounded-full bg-white/10">
                  <div className="h-full w-full rounded-full bg-gradient-to-r from-emerald-600 via-emerald-500 to-emerald-300" />
                </div>
                <span className="text-[13px] font-bold tabular-nums text-emerald-300">
                  100%
                </span>
              </div>
              <p className="mt-1 text-[12px] text-ondark-soft">
                Diagnóstico completado
              </p>
            </div>
          </div>
        </header>
      )}

      <div
        className={
          embebido ? "w-full" : "mx-auto w-full max-w-[1440px] px-6 py-8"
        }
      >
        <div className={embebido ? "" : "grid gap-8 lg:grid-cols-[264px_1fr]"}>
          {/* Sidebar estilo encuesta: Inicio + las 8 categorías. Oculto al
              embeber en la Suite (que ya tiene sus menús laterales). */}
          {!embebido && (
            <aside className="hidden lg:block">
              <div className="lg:sticky lg:top-24 lg:max-h-[calc(100vh-7.5rem)] lg:overflow-y-auto">
                {diag.empresa?.razonSocial && (
                  <div className="mb-5 px-1">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-emerald-700">
                      Empresa
                    </p>
                    <p className="mt-0.5 font-display text-xl font-bold leading-tight text-ink">
                      {diag.empresa.razonSocial}
                    </p>
                  </div>
                )}
                <nav className="flex flex-col gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setVistaGuia(false);
                      irA("top");
                    }}
                    className={`flex items-center gap-3 rounded-xl border px-3 py-1.5 text-left transition-colors ${
                      vistaGuia
                        ? "border-transparent hover:bg-white hover:shadow-sm"
                        : "border-emerald-300 bg-white shadow-sm"
                    }`}
                  >
                    <span
                      className={`flex h-7 w-7 flex-none items-center justify-center rounded-lg ${
                        vistaGuia
                          ? "bg-paper-2 text-navy-700"
                          : "bg-emerald-500 text-white"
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
                    <span className="text-[13px] font-semibold text-ink">
                      Inicio
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setVistaGuia(true);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className={`flex items-center gap-3 rounded-xl border px-3 py-1.5 text-left transition-colors ${
                      vistaGuia
                        ? "border-emerald-300 bg-white shadow-sm"
                        : "border-transparent hover:bg-white hover:shadow-sm"
                    }`}
                  >
                    <span
                      className={`flex h-7 w-7 flex-none items-center justify-center rounded-lg ${
                        vistaGuia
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
                        Nivel esperado a tu tamaño
                      </span>
                    </span>
                  </button>

                  <div className="my-1.5 h-px bg-line" />
                  <button
                    type="button"
                    onClick={() => setCatMenuAbierto((v) => !v)}
                    className="flex items-center justify-between px-3 pb-1 pt-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-muted transition-colors hover:text-ink"
                  >
                    Categorías
                    <svg
                      className={`h-3.5 w-3.5 transition-transform ${
                        catMenuAbierto ? "" : "-rotate-90"
                      }`}
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2.5}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden
                    >
                      <path d="m6 9 6 6 6-6" />
                    </svg>
                  </button>

                  {catMenuAbierto &&
                    categorias.map((c) => {
                      const s = semaforo(c.pct);
                      return (
                        <button
                          key={c.meta.dimension}
                          type="button"
                          onClick={() =>
                            irACategoria(c.meta.dimension, c.meta.slug)
                          }
                          className="flex items-center gap-3 rounded-xl border border-transparent px-3 py-1.5 text-left transition-colors hover:bg-white hover:shadow-sm"
                        >
                          <span className="flex h-7 w-7 flex-none items-center justify-center rounded-lg bg-paper-2 text-navy-700">
                            <DimensionIcon
                              slug={c.meta.slug}
                              className="h-5 w-5"
                            />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[13px] font-semibold text-ink">
                              {c.meta.nombre}
                            </span>
                            <span className="mt-1 flex items-center gap-2">
                              <span className="h-1 flex-1 overflow-hidden rounded-full bg-paper-2">
                                <span
                                  className={`block h-full rounded-full ${s.barra}`}
                                  style={{ width: `${Math.max(c.pct, 2)}%` }}
                                />
                              </span>
                              <span
                                className={`text-[11px] font-bold tabular-nums ${s.texto}`}
                              >
                                {c.pct}%
                              </span>
                            </span>
                          </span>
                        </button>
                      );
                    })}
                </nav>
              </div>
            </aside>
          )}

          <div className="min-w-0">
            {vistaGuia && (
              <GuiaTamano
                empresa={diag.empresa?.razonSocial ?? null}
                tamano={diag.empresa?.tamano ?? null}
              />
            )}
            {/* Siempre flex-col: las secciones se reordenan con `order` (ver
                "Lleva tu diagnóstico al siguiente nivel", que va al final). */}
            <div className={vistaGuia ? "hidden" : "flex flex-col gap-10"}>
              {/* ① Hero card estilo encuesta */}
              <section className="dg-fade-up relative overflow-hidden rounded-3xl bg-navy-900 text-ondark">
                <RadarDiagnostico
                  tone="dark"
                  className="pointer-events-none absolute -right-16 -top-10 hidden w-[340px] opacity-35 lg:block"
                />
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
                  <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
                    Tu nivel de madurez{" "}
                    <span className="text-emerald-400">RR.HH.</span>
                  </h1>
                  <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-ondark-soft">
                    {diag.empresa?.razonSocial
                      ? `${diag.empresa.razonSocial} · `
                      : ""}
                    Basado en tus respuestas (escala 1–5) y organizado por las 8
                    categorías de la suite, este es tu Nivel de Madurez
                    Organizacional.
                  </p>
                </div>
              </section>

              {/* Plan: Lleva tu diagnóstico al siguiente nivel. Va al final,
                  justo sobre "¿Qué sigue ahora?" (pedido de Patricio,
                  ago-2026): primero el cliente ve su resultado completo y
                  recién al final la oferta. */}
              <section className="dg-fade-up order-[90]">
                <h2 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                  Lleva tu diagnóstico al siguiente nivel
                </h2>
                <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-copy">
                  Ya sabes <strong>dónde estás</strong> y{" "}
                  <strong>cuánto arriesgas</strong>. Estos pasos te muestran{" "}
                  <strong>qué resolver</strong> y <strong>cómo</strong>, con
                  material del nivel de una consultora grande.
                </p>

                <div className="mt-6 grid gap-5 lg:grid-cols-3">
                  <PlanCard
                    estado="gratis"
                    paso="Paso 1"
                    titulo="Informe ejecutivo"
                    precio="Gratis"
                    precioSuffix="incluido con tu diagnóstico"
                    bullets={[
                      "Tus brechas, abiertas una por una",
                      "Hallazgos por cada una de las 8 áreas",
                      "Qué es urgente y por dónde partir",
                    ]}
                  >
                    <button
                      type="button"
                      onClick={descargarInforme}
                      disabled={descargandoInforme}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={2}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden
                      >
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" />
                      </svg>
                      {descargandoInforme
                        ? "Descargando…"
                        : "Descargar Informe Ejecutivo"}
                    </button>
                    <p className="mt-2 text-[12px] leading-relaxed text-muted">
                      También te lo enviamos al correo que registraste.
                    </p>
                  </PlanCard>

                  <PlanCard
                    estado="bloqueado"
                    paso="Paso 2"
                    titulo="Plan de acción"
                    precio="0,5 UF"
                    precioSuffix="pago único"
                    bullets={[
                      "Tu hoja de ruta con plazos",
                      "Carta Gantt operativa, lista para ejecutar",
                      "El qué, en qué orden y cuándo",
                    ]}
                  >
                    {solicitados.has("plan") ? (
                      <p className="text-[12.5px] leading-relaxed text-emerald-700">
                        Registramos tu interés. Te contactaremos al correo que
                        indicaste para coordinar.
                      </p>
                    ) : (
                      <>
                        <button
                          onClick={() => solicitar("plan")}
                          disabled={enviandoSolicitud === "plan"}
                          className="w-full rounded-xl border border-navy-700 px-5 py-2.5 text-sm font-semibold text-navy-800 transition-colors hover:bg-navy-900 hover:text-ondark disabled:opacity-50"
                        >
                          {enviandoSolicitud === "plan"
                            ? "Enviando…"
                            : "Solicitar plan"}
                        </button>
                        {errorSolicitud === "plan" && (
                          <p className="mt-2 text-center text-[12px] text-rose-600">
                            No pudimos registrar tu solicitud. Intenta de nuevo.
                          </p>
                        )}
                        <p className="mt-2 text-center text-[12px] text-muted">
                          o escríbenos por correo
                        </p>
                      </>
                    )}
                  </PlanCard>

                  <PlanCard
                    estado="bloqueado"
                    paso="Paso 3 · Opcional"
                    titulo="Acompañamiento"
                    precio="4 UF"
                    precioSuffix="/ mes"
                    bullets={[
                      "Asesoría durante la ejecución",
                      "Seguimiento y ajuste de prioridades",
                      "Apoyo experto, mes a mes",
                    ]}
                  >
                    {solicitados.has("acompanamiento") ? (
                      <p className="text-[12.5px] leading-relaxed text-emerald-700">
                        Registramos tu interés. Te contactaremos al correo que
                        indicaste para coordinar.
                      </p>
                    ) : (
                      <>
                        <button
                          onClick={() => solicitar("acompanamiento")}
                          disabled={enviandoSolicitud === "acompanamiento"}
                          className="w-full rounded-xl border border-navy-700 px-5 py-2.5 text-sm font-semibold text-navy-800 transition-colors hover:bg-navy-900 hover:text-ondark disabled:opacity-50"
                        >
                          {enviandoSolicitud === "acompanamiento"
                            ? "Enviando…"
                            : "Quiero acompañamiento"}
                        </button>
                        {errorSolicitud === "acompanamiento" && (
                          <p className="mt-2 text-center text-[12px] text-rose-600">
                            No pudimos registrar tu solicitud. Intenta de nuevo.
                          </p>
                        )}
                        <p className="mt-2 text-center text-[12px] text-muted">
                          o escríbenos por correo
                        </p>
                      </>
                    )}
                  </PlanCard>
                </div>

                <p className="mt-5 text-center text-[13px] leading-relaxed text-copy">
                  ¿Tienes dudas?{" "}
                  <a
                    href="mailto:contacto@ppthr.cl"
                    className="font-semibold text-emerald-700 underline underline-offset-2 hover:text-emerald-600"
                  >
                    contacto@ppthr.cl
                  </a>
                  . Estos servicios se preparan a tu medida tras el pago. El
                  diagnóstico es tuyo: lo recibes igual, avances o no.
                </p>
              </section>

              {/* Banner de puntaje: barras + dona + nivel + chips */}
              <section className="dg-fade-up rounded-2xl border border-line bg-white p-6 sm:p-8">
                <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-end">
                  {/* Dona */}
                  <div className="relative flex-none">
                    <svg viewBox="0 0 80 80" className="h-28 w-28 -rotate-90">
                      <circle
                        cx="40"
                        cy="40"
                        r={R}
                        fill="none"
                        stroke="var(--color-paper-2)"
                        strokeWidth="6"
                      />
                      <circle
                        cx="40"
                        cy="40"
                        r={R}
                        fill="none"
                        stroke="currentColor"
                        className={sem.texto}
                        strokeWidth="6"
                        strokeDasharray={CIRC}
                        strokeDashoffset={dashOffset}
                        strokeLinecap="round"
                        style={{ transition: "stroke-dashoffset .8s ease" }}
                      />
                    </svg>
                    <span className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="font-display text-2xl font-bold tabular-nums text-ink">
                        {pct}%
                      </span>
                      <span className="text-[10px] font-semibold uppercase tracking-wide text-muted">
                        Madurez
                      </span>
                    </span>
                  </div>

                  {/* Texto */}
                  <div className="min-w-0 flex-1 text-center sm:text-left">
                    <h2 className="font-display text-2xl font-bold text-ink">
                      {nivel.label}
                    </h2>
                    <p className="mt-1 line-clamp-2 text-[15px] leading-relaxed text-copy">
                      {nivel.desc}
                    </p>
                    <div className="mt-4 flex flex-wrap justify-center gap-2 sm:justify-start">
                      <Chip
                        valor={chips.si}
                        tono="emerald"
                        label="implementados"
                      />
                      <Chip
                        valor={chips.par}
                        tono="amber"
                        label="en desarrollo"
                      />
                      <Chip valor={chips.no} tono="rose" label="brechas" />
                    </div>
                  </div>

                  {/* Gráfico de barras — derecha, solo sm+ */}
                  <div className="hidden flex-none sm:block">
                    <div
                      className="flex items-end gap-2.5"
                      style={{ height: 140 }}
                    >
                      {NIVELES.map((n, i) => {
                        const activo = i === iNivel;
                        const superado = i < iNivel;
                        const barH = (i + 1) * 26;
                        return (
                          <div
                            key={n.num}
                            className="flex w-14 flex-col items-center justify-end"
                            style={{ height: 140 }}
                          >
                            <div
                              className="relative w-full rounded"
                              style={{
                                height: barH,
                                background: COLORES_NIVEL[i],
                                opacity: activo ? 1 : superado ? 0.4 : 0.15,
                              }}
                            >
                              {activo && (
                                <span className="absolute inset-0 flex items-center justify-center text-[9px] font-bold text-white">
                                  TÚ
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    <div className="mt-1.5 flex gap-2.5">
                      {NIVELES.map((n, i) => (
                        <span
                          key={n.num}
                          className={`w-14 text-center text-[9px] font-semibold leading-tight ${
                            i === iNivel ? "text-ink" : "text-muted/50"
                          }`}
                        >
                          {n.label}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </section>

              {/* Escala de niveles — grilla de 5 tarjetas */}
              <section className="dg-fade-up grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                {NIVELES.map((n, i) => {
                  const activo = i === iNivel;
                  const superado = i < iNivel;
                  const siguiente = i === iNivel + 1;
                  return (
                    <div
                      key={n.num}
                      className={`flex flex-col rounded-2xl border p-4 transition-all ${
                        activo
                          ? "border-navy-900 bg-white shadow-md"
                          : superado
                            ? "border-line bg-paper-2/50"
                            : "border-line bg-white opacity-40"
                      }`}
                    >
                      {/* Franja de color */}
                      <div
                        className="mb-3 h-1 w-full rounded-full"
                        style={{ background: COLORES_NIVEL[i] }}
                      />

                      {/* Etiquetas */}
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[10px] font-semibold uppercase tracking-wide text-muted">
                          Nivel {n.num}
                        </span>
                        {activo && (
                          <span className="rounded-full bg-emerald-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                            TÚ
                          </span>
                        )}
                        {superado && (
                          <svg
                            className="h-3.5 w-3.5 text-emerald-500"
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
                      </div>

                      {/* Nombre */}
                      <h3
                        className={`mt-1 font-display text-[14px] font-bold leading-tight ${
                          activo ? "text-ink" : "text-copy"
                        }`}
                      >
                        {n.label}
                      </h3>

                      {/* Descripción */}
                      <p className="mt-2 flex-1 text-[11.5px] leading-relaxed text-copy">
                        {n.desc}
                      </p>

                      {/* Cómo escalar — nivel actual + siguiente */}
                      {(activo || siguiente) && (
                        <p className="mt-3 border-t border-line pt-3 text-[11px] leading-relaxed text-muted">
                          <span className="font-semibold text-ink">
                            {activo ? "¿Cómo escalar?" : "Para llegar aquí:"}
                          </span>{" "}
                          {n.escalar}
                        </p>
                      )}
                    </div>
                  );
                })}
              </section>

              {/* Exposición a multas (legal) */}
              {multa.count > 0 && (
                <section className="dg-fade-up rounded-2xl border border-rose-200 bg-rose-50/70 p-6">
                  <div className="flex items-center gap-2 text-[13px] font-semibold text-rose-700">
                    <svg
                      className="h-[18px] w-[18px] flex-none"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden
                    >
                      <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
                      <path d="M12 9v4" />
                      <path d="M12 17h.01" />
                    </svg>
                    Exposición a multas por fiscalización laboral y sanitaria
                  </div>
                  <div className="mt-1 font-display text-2xl font-bold tabular-nums text-rose-700">
                    {fmtCLP(multa.min)} – {fmtCLP(multa.max)}
                    {multa.variable && " +"}
                  </div>
                  <p className="mt-2 text-[12.5px] leading-relaxed text-rose-800/80">
                    Según <strong>{multa.count}</strong> incumplimiento
                    {multa.count === 1 ? "" : "s"} marcado
                    {multa.count === 1 ? "" : "s"}. El monto puede multiplicarse
                    por trabajador afectado.
                  </p>
                </section>
              )}

              {/* Fortalezas y Brechas por dimensión */}
              <section className="dg-fade-up rounded-2xl border border-line bg-white p-6">
                <h2 className="font-display text-xl font-bold text-ink">
                  Fortalezas y Brechas
                </h2>
                <p className="mt-0.5 text-[13px] text-muted">
                  Tu radiografía: dónde estás firme y dónde está tu mayor
                  riesgo, según tus puntajes.
                </p>

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  {/* Fortalezas */}
                  <div className="rounded-xl bg-emerald-50/70 p-4">
                    <div className="mb-4 flex items-center gap-2.5">
                      <span className="flex h-7 w-7 flex-none items-center justify-center rounded-full bg-emerald-500 text-white">
                        <svg
                          className="h-3.5 w-3.5"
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
                      <p className="text-[12px] font-bold uppercase tracking-wide text-emerald-700">
                        Tus fortalezas
                      </p>
                    </div>
                    <ul className="space-y-3.5">
                      {fortalezas.map((d) => (
                        <li key={d.meta.dimension} className="space-y-1.5">
                          <div className="flex items-center gap-2">
                            <DimensionIcon
                              slug={d.meta.slug}
                              className="h-3.5 w-3.5 flex-none text-emerald-600"
                            />
                            <span className="flex-1 truncate text-[13px] font-medium text-copy">
                              {d.meta.nombre}
                            </span>
                            <span className="text-[12px] font-bold tabular-nums text-emerald-700">
                              {d.pct}%
                            </span>
                          </div>
                          <div className="h-1.5 overflow-hidden rounded-full bg-emerald-100">
                            <div
                              className="h-full rounded-full bg-emerald-500"
                              style={{ width: `${d.pct}%` }}
                            />
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Brechas */}
                  <div className="rounded-xl bg-rose-50/70 p-4">
                    <div className="mb-4 flex items-center gap-2.5">
                      <span className="flex h-7 w-7 flex-none items-center justify-center rounded-full bg-rose-500 text-white">
                        <svg
                          className="h-3.5 w-3.5"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={2.5}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden
                        >
                          <path d="M12 9v4M12 17h.01M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                        </svg>
                      </span>
                      <p className="text-[12px] font-bold uppercase tracking-wide text-rose-600">
                        Tus brechas críticas
                      </p>
                    </div>
                    <ul className="space-y-3.5">
                      {brechasDim.map((d) => (
                        <li key={d.meta.dimension} className="space-y-1.5">
                          <div className="flex items-center gap-2">
                            <DimensionIcon
                              slug={d.meta.slug}
                              className="h-3.5 w-3.5 flex-none text-rose-500"
                            />
                            <span className="flex-1 truncate text-[13px] font-medium text-copy">
                              {d.meta.nombre}
                            </span>
                            <span className="text-[12px] font-bold tabular-nums text-rose-600">
                              {d.pct}%
                            </span>
                          </div>
                          <div className="h-1.5 overflow-hidden rounded-full bg-rose-100">
                            <div
                              className="h-full rounded-full bg-rose-400"
                              style={{ width: `${d.pct}%` }}
                            />
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </section>

              {/* Madurez por categoría */}
              <section
                id="madurez"
                className="dg-fade-up scroll-mt-24 rounded-2xl border border-line bg-white p-6"
              >
                <h2 className="font-display text-xl font-bold text-ink">
                  Madurez por categoría
                </h2>
                <p className="mt-0.5 text-[13px] text-muted">
                  Haz clic en una categoría para ver sus fortalezas y puntos a
                  mejorar.
                </p>
                <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-[12px] font-semibold">
                  <span className="text-emerald-700">Maduro (70–100%)</span>
                  <span className="text-amber-600">En desarrollo (40–69%)</span>
                  <span className="text-rose-600">Crítico (0–39%)</span>
                </div>
                <div className="mt-5 space-y-2">
                  {categorias.map((c) => {
                    const s = semaforo(c.pct);
                    const meta = META_ESPERADO[c.code];
                    const abierta = catAbiertas.has(c.meta.dimension);
                    const esLegal = c.meta.slug === "cumplimiento";
                    const { forts, mejs } = fortMej(c.preguntas);
                    return (
                      <div
                        key={c.meta.dimension}
                        id={`cat-${c.meta.slug}`}
                        className="scroll-mt-24 overflow-hidden rounded-xl border border-line"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setCatAbiertas((prev) => {
                              const next = new Set(prev);
                              if (next.has(c.meta.dimension))
                                next.delete(c.meta.dimension);
                              else next.add(c.meta.dimension);
                              return next;
                            })
                          }
                          className="flex w-full items-center gap-3 p-3 text-left transition-colors hover:bg-paper/50"
                        >
                          <span className="flex w-[150px] min-w-[150px] items-center gap-2 text-[13px] font-medium text-ink">
                            <DimensionIcon
                              slug={c.meta.slug}
                              className="h-4 w-4 flex-none text-emerald-600"
                            />
                            <span className="truncate">{c.meta.nombre}</span>
                          </span>
                          <span
                            className={`hidden flex-none rounded-full px-2 py-0.5 text-[10px] font-bold sm:inline-block ${meta.chip}`}
                          >
                            {meta.short}
                          </span>
                          <div className="h-4 flex-1 overflow-hidden rounded bg-paper-2">
                            <div
                              className={`h-full rounded transition-all ${s.barra}`}
                              style={{ width: `${Math.max(c.pct, 2)}%` }}
                            />
                          </div>
                          <span
                            className={`w-10 text-right text-[13px] font-bold tabular-nums ${s.texto}`}
                          >
                            {c.pct}%
                          </span>
                          <span className="w-3 flex-none text-[10px] text-muted">
                            {abierta ? "▲" : "▼"}
                          </span>
                        </button>

                        {abierta && (
                          <div className="border-t border-line p-4">
                            <div
                              className={`mb-4 inline-block rounded-lg px-2.5 py-1 text-[11px] font-semibold ${meta.chip}`}
                            >
                              Para tu tamaño: {meta.short}. {meta.nota}
                            </div>
                            <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
                              <div>
                                <p className="mb-2 text-[12px] font-bold uppercase tracking-wide text-emerald-700">
                                  {esLegal ? "Cumple" : "Fortalezas"} (
                                  {forts.length})
                                </p>
                                {forts.length ? (
                                  <ul className="space-y-1.5">
                                    {forts.map((t, i) => (
                                      <li
                                        key={i}
                                        className="flex gap-2 text-[12.5px] leading-relaxed text-copy"
                                      >
                                        <span className="text-emerald-500">
                                          •
                                        </span>
                                        {t}
                                      </li>
                                    ))}
                                  </ul>
                                ) : (
                                  <p className="text-[12.5px] italic text-muted">
                                    Aún no hay respuestas altas en esta
                                    categoría.
                                  </p>
                                )}
                              </div>
                              <div>
                                <p className="mb-2 text-[12px] font-bold uppercase tracking-wide text-rose-600">
                                  {esLegal ? "No cumple" : "Puntos a mejorar"} (
                                  {mejs.length})
                                </p>
                                {mejs.length ? (
                                  <ul className="space-y-1.5">
                                    {mejs.map((t, i) => (
                                      <li
                                        key={i}
                                        className="flex gap-2 text-[12.5px] leading-relaxed text-copy"
                                      >
                                        <span className="text-rose-500">•</span>
                                        {t}
                                      </li>
                                    ))}
                                  </ul>
                                ) : (
                                  <p className="text-[12.5px] italic text-muted">
                                    Sin puntos críticos aquí. ¡Bien!
                                  </p>
                                )}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Top brechas prioritarias */}
              {brechas.length > 0 && (
                <section className="dg-fade-up rounded-2xl border border-line bg-white p-6">
                  <h2 className="font-display text-xl font-bold text-ink">
                    Top brechas prioritarias
                  </h2>
                  <p className="mt-0.5 text-[13px] text-muted">
                    Mostrando las {brechas.length} más críticas.
                  </p>
                  <ul className="mt-5 space-y-2.5">
                    {brechas.map((b, i) => {
                      const c = prioColor[b.prioridad];
                      return (
                        <li
                          key={i}
                          className="flex items-start gap-3 rounded-xl border border-line bg-paper/40 p-3.5"
                        >
                          <span
                            className={`mt-1.5 h-2.5 w-2.5 flex-none rounded-full ${c.barra}`}
                          />
                          <div className="min-w-0">
                            <p className="text-[14px] font-medium leading-relaxed text-ink">
                              {b.texto}
                            </p>
                            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[12px]">
                              <span className="inline-flex items-center gap-1.5 text-muted">
                                <DimensionIcon
                                  slug={b.slug}
                                  className="h-3.5 w-3.5"
                                />
                                {b.dimension}
                              </span>
                              <span
                                className={`rounded-full px-2 py-0.5 font-semibold ${c.chipBg} ${c.chipTxt}`}
                              >
                                {b.prioridad}
                              </span>
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              )}

              {/* Pie: ¿Qué sigue ahora? */}
              <section className="dg-fade-up order-[100]">
                <h2 className="font-display text-xl font-bold text-ink">
                  ¿Qué sigue ahora?
                </h2>
                <p className="mt-1 text-[14px] leading-relaxed text-copy">
                  Aplica tu plan, mide el avance y vuelve a diagnosticar para
                  ver cómo evoluciona tu madurez.
                </p>

                <div className="mt-5 grid gap-5 sm:grid-cols-2">
                  {/* Plan de acción */}
                  <div className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-6">
                    <div className="flex items-start gap-3">
                      <span className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-navy-900 text-ondark">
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
                          <path d="M9 11l3 3L22 4" />
                          <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
                        </svg>
                      </span>
                      <div className="min-w-0">
                        <p className="font-display text-[15px] font-bold text-ink">
                          Plan de acción
                        </p>
                        <p className="text-[12px] text-muted">
                          0,5 UF · pago único
                        </p>
                      </div>
                    </div>
                    <p className="text-[13px] leading-relaxed text-copy">
                      Carta Gantt operativa con plazos y prioridades, lista para
                      ejecutar.
                    </p>
                    {solicitados.has("plan") ? (
                      <p className="flex items-center gap-1.5 text-[13px] font-semibold text-emerald-700">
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
                        Solicitud enviada. Te contactaremos pronto.
                      </p>
                    ) : (
                      <>
                        <button
                          onClick={() => solicitar("plan")}
                          disabled={enviandoSolicitud === "plan"}
                          className="mt-auto w-full rounded-xl bg-navy-900 px-4 py-2.5 text-sm font-semibold text-ondark transition-colors hover:bg-navy-800 disabled:opacity-50"
                        >
                          {enviandoSolicitud === "plan"
                            ? "Enviando…"
                            : "Solicitar Plan de Acción"}
                        </button>
                        {errorSolicitud === "plan" && (
                          <p className="text-[12px] text-rose-600">
                            No pudimos registrar tu solicitud. Intenta de nuevo.
                          </p>
                        )}
                      </>
                    )}
                  </div>

                  {/* Acompañamiento */}
                  <div className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-6">
                    <div className="flex items-start gap-3">
                      <span className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-emerald-600 text-white">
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
                          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                          <circle cx="9" cy="7" r="4" />
                          <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
                        </svg>
                      </span>
                      <div className="min-w-0">
                        <p className="font-display text-[15px] font-bold text-ink">
                          Acompañamiento
                        </p>
                        <p className="text-[12px] text-muted">4 UF / mes</p>
                      </div>
                    </div>
                    <p className="text-[13px] leading-relaxed text-copy">
                      Asesoría experta durante la ejecución, con seguimiento mes
                      a mes.
                    </p>
                    {solicitados.has("acompanamiento") ? (
                      <p className="flex items-center gap-1.5 text-[13px] font-semibold text-emerald-700">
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
                        Solicitud enviada. Te contactaremos pronto.
                      </p>
                    ) : (
                      <>
                        <button
                          onClick={() => solicitar("acompanamiento")}
                          disabled={enviandoSolicitud === "acompanamiento"}
                          className="mt-auto w-full rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-500 disabled:opacity-50"
                        >
                          {enviandoSolicitud === "acompanamiento"
                            ? "Enviando…"
                            : "Solicitar Acompañamiento"}
                        </button>
                        {errorSolicitud === "acompanamiento" && (
                          <p className="text-[12px] text-rose-600">
                            No pudimos registrar tu solicitud. Intenta de nuevo.
                          </p>
                        )}
                      </>
                    )}
                  </div>
                </div>

                {/* Rehacer: solo en la Suite (el cliente con cuenta es quien
                    vuelve a medirse cada cierto tiempo). No borra nada: crea
                    un diagnóstico nuevo y el anterior queda de histórico. */}
                {embebido && (
                  <div className="mt-5 flex flex-col gap-4 rounded-2xl border border-line bg-paper-2/40 p-6 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <p className="font-display text-[15px] font-bold text-ink">
                        ¿Ya aplicaste mejoras?
                      </p>
                      <p className="mt-1 text-[13px] leading-relaxed text-copy">
                        Vuelve a responder el diagnóstico para medir cómo avanzó
                        tu madurez. Este resultado se guarda como histórico, no
                        se pierde.
                      </p>
                    </div>
                    <button
                      onClick={nuevoDiagnostico}
                      disabled={reiniciando}
                      className="w-full flex-none rounded-xl border border-navy-700 px-5 py-2.5 text-sm font-semibold text-navy-800 transition-colors hover:bg-navy-900 hover:text-ondark disabled:opacity-50 sm:w-auto"
                    >
                      {reiniciando ? "Creando…" : "Rehacer diagnóstico"}
                    </button>
                  </div>
                )}
              </section>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function PlanCard({
  estado,
  paso,
  titulo,
  precio,
  precioSuffix,
  bullets,
  children,
}: {
  estado: "gratis" | "bloqueado";
  paso: string;
  titulo: string;
  precio: string;
  precioSuffix: string;
  bullets: string[];
  children: React.ReactNode;
}) {
  const gratis = estado === "gratis";
  return (
    <article
      className={`flex flex-col overflow-hidden rounded-2xl border bg-white ${
        gratis ? "border-emerald-300" : "border-line"
      }`}
    >
      <div
        className={`flex items-center justify-center gap-2 border-b px-4 py-2.5 text-[11px] font-bold uppercase tracking-wide ${
          gratis
            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
            : "border-line bg-paper-2 text-muted"
        }`}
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
          {gratis ? (
            <>
              <circle cx="12" cy="12" r="9" />
              <path d="m8.5 12 2.5 2.5 4.5-5" />
            </>
          ) : (
            <>
              <rect x="5" y="11" width="14" height="9" rx="2" />
              <path d="M8 11V8a4 4 0 0 1 8 0v3" />
            </>
          )}
        </svg>
        {gratis ? "Tuyo · Gratis" : "Contenido bloqueado"}
      </div>
      <div className="flex flex-1 flex-col p-6">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
          {paso}
        </p>
        <h3 className="mt-1 font-display text-lg font-bold text-ink">
          {titulo}
        </h3>
        <div className="mt-2 flex items-baseline gap-1.5">
          <span
            className={`font-display text-2xl font-bold ${
              gratis ? "text-emerald-600" : "text-ink"
            }`}
          >
            {precio}
          </span>
          <span className="text-[12px] text-muted">{precioSuffix}</span>
        </div>
        <ul className="mt-4 space-y-2 text-[13px] leading-relaxed text-copy">
          {bullets.map((b) => (
            <li key={b} className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 flex-none rounded-full bg-emerald-500" />
              {b}
            </li>
          ))}
        </ul>
        <div className="mt-auto pt-5">{children}</div>
      </div>
    </article>
  );
}

function Chip({
  valor,
  tono,
  label,
}: {
  valor: number;
  tono: "emerald" | "amber" | "rose";
  label: string;
}) {
  const tonos = {
    emerald: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
    rose: "bg-rose-50 text-rose-700",
  } as const;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-semibold ${tonos[tono]}`}
    >
      <span className="tabular-nums">{valor}</span>
      {label}
    </span>
  );
}
