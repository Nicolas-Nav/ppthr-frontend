"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api, TIMEOUT_INFORMES } from "@/lib/api";
import { sesionActiva } from "@/lib/auth";
import { descargarArchivo } from "@/lib/descargarArchivo";
import { useToast } from "@/components/ui/Toast";
import { IconoSuite } from "@/components/empresa/IconoSuite";
import type { TipoInforme, EstadoInforme } from "@/types";

const TIPOS: {
  tipo: TipoInforme;
  nombre: string;
  desc: string;
  ext: string;
  icono: string;
}[] = [
  {
    tipo: "EJECUTIVO",
    nombre: "Informe Ejecutivo",
    desc: "Diagnóstico narrativo de tu madurez por las 8 categorías, con hallazgos y recomendaciones.",
    ext: "pdf",
    icono: "informes",
  },
  {
    tipo: "HOJA_RUTA",
    nombre: "Hoja de Ruta",
    desc: "Plan por etapas con plazos y responsables para cerrar tus brechas.",
    ext: "pptx",
    icono: "plan",
  },
  {
    tipo: "GANTT",
    nombre: "Carta Gantt",
    desc: "Cronograma operativo del plan, listo para hacerle seguimiento.",
    ext: "xlsx",
    icono: "cuadro",
  },
];

interface InformeItem {
  id: number;
  tipo: TipoInforme;
  estado: EstadoInforme;
  fechaGeneracion: string;
}
interface DiagnosticoCli {
  id: number;
  estado: "FORMULARIO" | "INICIADO" | "COMPLETADO";
  tokenContinuacion: string;
  fecha: string;
}
interface ClienteSuiteResp {
  empresa: { diagnosticos: DiagnosticoCli[] } | null;
}

function fechaCorta(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("es-CL", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

/** Ícono de descarga (bandeja + flecha). */
function IconoDescarga({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </svg>
  );
}

export function MisInformes() {
  const [csId] = useState<number | null>(() =>
    typeof window === "undefined"
      ? null
      : (sesionActiva()?.clienteSuiteId ?? null),
  );
  const [diagId, setDiagId] = useState<number | null | undefined>(undefined);
  const [diagToken, setDiagToken] = useState<string | null>(null);
  const [informes, setInformes] = useState<InformeItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState<number | null>(null);
  const [solicitando, setSolicitando] = useState(false);
  const [solicitado, setSolicitado] = useState(false);
  const [generando, setGenerando] = useState(false);
  const toast = useToast();

  // Paso 1: obtener el diagnóstico completado del cliente.
  useEffect(() => {
    if (!csId) return;
    let vivo = true;
    api
      .get<ClienteSuiteResp>(`/clientes-suite/${csId}`)
      .then((d) => {
        if (!vivo) return;
        const comp = (d.empresa?.diagnosticos ?? [])
          .filter((x) => x.estado === "COMPLETADO")
          .sort((a, b) => b.fecha.localeCompare(a.fecha))[0];
        setDiagId(comp ? comp.id : null);
        setDiagToken(comp ? comp.tokenContinuacion : null);
      })
      .catch(() => {
        if (vivo) setError("No pudimos cargar tus informes.");
      });
    return () => {
      vivo = false;
    };
  }, [csId]);

  // Paso 2: cargar los informes de ese diagnóstico.
  useEffect(() => {
    if (!diagId) return;
    let vivo = true;
    api
      .get<InformeItem[]>(`/informes/diagnostico/${diagId}`)
      .then((d) => {
        if (vivo) setInformes(d);
      })
      .catch(() => {
        if (vivo) setError("No pudimos cargar tus informes.");
      });
    return () => {
      vivo = false;
    };
  }, [diagId]);

  const descargar = async (inf: InformeItem, ext: string) => {
    setOcupado(inf.id);
    try {
      await descargarArchivo(
        `/informes/${inf.id}/descargar`,
        `${inf.tipo}.${ext}`,
      );
    } catch {
      toast.error("No se pudo descargar el informe.");
    } finally {
      setOcupado(null);
    }
  };

  // Genera el Informe Ejecutivo del propio cliente si aún no existe y recarga la
  // lista para habilitar la descarga (auto-servicio, gratis).
  const generarEjecutivo = async () => {
    if (!diagId) return;
    setGenerando(true);
    setError(null);
    try {
      // Genera el informe con Claude: tarda ~1 min, muy por encima del corte
      // por defecto de 30 s.
      await api.post(`/informes/ejecutivo/${diagId}`, {}, TIMEOUT_INFORMES);
      const lista = await api.get<InformeItem[]>(
        `/informes/diagnostico/${diagId}`,
      );
      setInformes(lista);
      toast.exito("Tu Informe Ejecutivo está listo para descargar.");
    } catch {
      toast.error("No pudimos generar tu informe. Intenta de nuevo.");
    } finally {
      setGenerando(false);
    }
  };

  // Solicita el Plan de acción (desbloquea Hoja de Ruta + Carta Gantt). Reusa el
  // endpoint público con el token del diagnóstico del propio cliente.
  const solicitarPlan = async () => {
    if (!diagToken) return;
    setSolicitando(true);
    setError(null);
    try {
      await api.post("/solicitudes/publica", {
        token: diagToken,
        tipoServicio: "PLAN_ACCION",
      });
      setSolicitado(true);
      toast.exito(
        "Solicitud enviada. Te contactaremos para coordinar el Plan de acción.",
      );
    } catch {
      toast.error("No pudimos registrar tu solicitud. Intenta de nuevo.");
    } finally {
      setSolicitando(false);
    }
  };

  const cargando =
    (diagId === undefined && !error) || (diagId && !informes && !error);

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      {/* Migas */}
      <p className="text-[12.5px] text-muted">
        <Link href="/portada" className="transition-colors hover:text-ink">
          Portada
        </Link>{" "}
        <span className="text-muted/50">›</span> Mis Informes
      </p>

      {/* Hero */}
      <section className="dg-fade-up relative overflow-hidden rounded-3xl bg-gradient-to-br from-navy-900 to-navy-800 p-8 text-ondark sm:p-10">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full"
          style={{
            background:
              "radial-gradient(circle, rgba(34,185,138,0.18), transparent 68%)",
          }}
        />
        <div className="relative">
          <p className="dg-eyebrow text-emerald-300">Estrategia</p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-[2.2rem]">
            Mis Informes
          </h1>
          <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-ondark-soft">
            Tu Informe Ejecutivo está incluido y listo para descargar. La Hoja
            de Ruta y la Carta Gantt se habilitan al contratar el Plan de
            acción.
          </p>
        </div>
      </section>

      {error && (
        <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </p>
      )}

      {cargando && (
        <div className="grid gap-4 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-52 animate-pulse rounded-2xl border border-line bg-paper-2/60"
            />
          ))}
        </div>
      )}

      {diagId === null && !error && (
        <div className="rounded-2xl border border-dashed border-line bg-white px-6 py-12 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <IconoSuite nombre="informes" className="h-6 w-6" />
          </span>
          <p className="mt-3 text-[14px] font-semibold text-ink">
            Aún no tienes informes
          </p>
          <p className="mx-auto mt-1 max-w-sm text-[13px] text-muted">
            Tus informes aparecerán aquí cuando completes tu diagnóstico de
            madurez.
          </p>
          <Link
            href="/mi-diagnostico"
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-emerald-700"
          >
            Ir a mi diagnóstico
          </Link>
        </div>
      )}

      {diagId && informes && (
        <div className="grid gap-4 lg:grid-cols-3">
          {TIPOS.map((t) => {
            const inf = informes.find((i) => i.tipo === t.tipo);
            const esPago = t.tipo !== "EJECUTIVO";
            const descargable = !!inf && (!esPago || inf.estado === "ACTIVADO");
            const bajando = !!inf && ocupado === inf.id;

            return (
              <div
                key={t.tipo}
                className={`group relative flex flex-col overflow-hidden rounded-2xl border bg-white p-5 transition-all duration-200 ${
                  descargable
                    ? "border-emerald-200 shadow-[0_10px_28px_rgba(15,145,104,0.09)]"
                    : "border-line hover:border-line/80"
                }`}
              >
                <div className="flex items-start justify-between">
                  <span
                    className={`flex h-11 w-11 items-center justify-center rounded-xl transition-colors ${
                      descargable
                        ? "bg-emerald-600 text-white"
                        : "bg-emerald-50 text-emerald-600 group-hover:bg-emerald-100"
                    }`}
                  >
                    <IconoSuite
                      nombre={t.icono}
                      className="h-[22px] w-[22px]"
                    />
                  </span>
                  {!esPago ? (
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-700">
                      Incluido
                    </span>
                  ) : descargable ? (
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-700">
                      Activado
                    </span>
                  ) : (
                    <span className="rounded-full bg-paper-2 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-muted">
                      Plan · 0,5 UF
                    </span>
                  )}
                </div>

                <h3 className="mt-4 font-display text-[15.5px] font-bold text-ink">
                  {t.nombre}
                </h3>
                <p className="mt-1.5 flex-1 text-[12.5px] leading-relaxed text-muted">
                  {t.desc}
                </p>

                <div className="mt-3 flex items-center gap-2 text-[11px] font-medium text-muted/80">
                  <span className="rounded bg-paper-2 px-1.5 py-0.5 font-semibold uppercase tracking-wide">
                    {t.ext}
                  </span>
                  {descargable && inf && (
                    <span>Generado el {fechaCorta(inf.fechaGeneracion)}</span>
                  )}
                </div>

                <div className="mt-4">
                  {descargable ? (
                    <button
                      type="button"
                      onClick={() => descargar(inf!, t.ext)}
                      disabled={bajando}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-[13.5px] font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
                    >
                      <IconoDescarga className="h-4 w-4" />
                      {bajando ? "Descargando…" : "Descargar"}
                    </button>
                  ) : t.tipo === "EJECUTIVO" ? (
                    <>
                      <button
                        type="button"
                        onClick={generarEjecutivo}
                        disabled={generando}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-[13.5px] font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
                      >
                        {generando ? "Generando…" : "Generar informe"}
                      </button>
                      <p className="mt-2 text-[11.5px] leading-relaxed text-muted">
                        Se arma al momento desde tu diagnóstico; puede tardar
                        unos segundos.
                      </p>
                    </>
                  ) : solicitado ? (
                    <p className="inline-flex items-center gap-2 rounded-xl bg-emerald-50 px-3.5 py-2.5 text-[12.5px] font-medium text-emerald-700">
                      <svg
                        className="h-4 w-4 flex-none"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={2.2}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden
                      >
                        <path d="M20 6 9 17l-5-5" />
                      </svg>
                      Solicitud enviada. Te contactaremos.
                    </p>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={solicitarPlan}
                        disabled={solicitando || !diagToken}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-navy-700 px-4 py-2.5 text-[13.5px] font-semibold text-navy-800 transition-colors hover:bg-navy-900 hover:text-white disabled:opacity-50"
                      >
                        {solicitando ? "Enviando…" : "Solicitar plan"}
                      </button>
                      <p className="mt-2 text-[11.5px] leading-relaxed text-muted">
                        Se desbloquea con el Plan de acción (incluye Hoja de
                        Ruta y Carta Gantt).
                      </p>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
