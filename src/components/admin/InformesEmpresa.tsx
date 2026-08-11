"use client";

import { useCallback, useEffect, useState } from "react";
import { api, TIMEOUT_INFORMES } from "@/lib/api";
import { descargarArchivo } from "@/lib/descargarArchivo";
import { useToast } from "@/components/ui/Toast";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import type { TipoInforme, EstadoInforme } from "@/types";

const TIPOS: {
  tipo: TipoInforme;
  nombre: string;
  desc: string;
  ext: string;
  gratis: boolean;
  icono: React.ReactNode;
}[] = [
  {
    tipo: "EJECUTIVO",
    nombre: "Informe Ejecutivo",
    desc: "Diagnóstico narrativo por las 8 dimensiones. Gratis, se activa solo.",
    ext: "pdf",
    gratis: true,
    icono: (
      <>
        <path d="M7 3.5h7l3 3V20a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4.5a1 1 0 0 1 1-1Z" />
        <path d="M14 3.5V7h3M8.5 12h7M8.5 15.5h7" />
      </>
    ),
  },
  {
    tipo: "HOJA_RUTA",
    nombre: "Hoja de Ruta",
    desc: "Plan por etapas en formato SMART. Requiere activación (pago).",
    ext: "pptx",
    gratis: false,
    icono: (
      <>
        <circle cx="5" cy="18" r="2" />
        <circle cx="12" cy="6" r="2" />
        <circle cx="19" cy="14" r="2" />
        <path d="M6.5 16.5 10.5 8M13.5 7.5l4 5" />
      </>
    ),
  },
  {
    tipo: "GANTT",
    nombre: "Carta Gantt",
    desc: "Cronograma operativo con cuadro de mando. Requiere activación (pago).",
    ext: "xlsx",
    gratis: false,
    icono: (
      <>
        <path d="M4 4v16h16" />
        <path d="M7 15h4M7 11h7M7 7h2" />
      </>
    ),
  },
];

interface InformeItem {
  id: number;
  tipo: TipoInforme;
  estado: EstadoInforme;
  fechaGeneracion: string;
}

export function InformesEmpresa({
  diagnosticoId,
  empresaNombre,
  esCliente,
}: {
  diagnosticoId: number;
  empresaNombre: string;
  esCliente: boolean;
}) {
  const toast = useToast();
  const [informes, setInformes] = useState<InformeItem[] | null>(null);
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [confirmar, setConfirmar] = useState<{
    tipo: TipoInforme;
    nombre: string;
  } | null>(null);

  // Cliente Suite: los 3 informes. Empresa normal: solo el Ejecutivo (gratis).
  const visibles = esCliente ? TIPOS : TIPOS.filter((t) => t.gratis);

  const cargar = useCallback(() => {
    return api
      .get<InformeItem[]>(`/informes/diagnostico/${diagnosticoId}`)
      .then(setInformes)
      .catch(() => toast.error("No pudimos cargar los informes."));
  }, [diagnosticoId, toast]);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  const generar = async (tipo: TipoInforme, nombre: string) => {
    setConfirmar(null);
    setOcupado(`gen-${tipo}`);
    try {
      // Lo genera Claude: bastante más que el corte por defecto de 30 s.
      await api.post(
        `/informes/diagnostico/${diagnosticoId}/${tipo}`,
        undefined,
        TIMEOUT_INFORMES,
      );
      await cargar();
      toast.exito(`${nombre} generado.`);
    } catch (err) {
      const motivo = err instanceof Error ? err.message : "";
      toast.error(
        motivo && !motivo.startsWith("Error ")
          ? motivo
          : "No se pudo generar el informe. Revisa el saldo de la API de IA.",
      );
    } finally {
      setOcupado(null);
    }
  };

  const activar = async (id: number, nombre: string) => {
    setOcupado(`act-${id}`);
    try {
      await api.patch(`/informes/${id}/activar`);
      await cargar();
      toast.exito(`${nombre} activado. La empresa ya puede descargarlo.`);
    } catch {
      toast.error("No se pudo activar el informe.");
    } finally {
      setOcupado(null);
    }
  };

  const descargar = async (inf: InformeItem, ext: string, nombre: string) => {
    setOcupado(`dl-${inf.id}`);
    try {
      await descargarArchivo(
        `/informes/${inf.id}/descargar`,
        `${inf.tipo}.${ext}`,
      );
      toast.exito(`Descargando ${nombre}.`);
    } catch {
      toast.error("No se pudo descargar el informe.");
    } finally {
      setOcupado(null);
    }
  };

  return (
    <section className="rounded-2xl border border-line bg-white p-6">
      <h2 className="font-display text-lg font-bold text-ink">Informes</h2>
      <p className="mt-1 text-[13px] text-muted">
        {esCliente
          ? "Los 3 entregables: Informe Ejecutivo (gratis), Hoja de Ruta y Carta Gantt."
          : "Informe Ejecutivo (gratuito). Los otros dos se habilitan al pasar a Cliente Suite."}
      </p>

      <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {visibles.map((t) => {
          const inf = informes?.find((i) => i.tipo === t.tipo);
          const generando = ocupado === `gen-${t.tipo}`;
          const activado = inf?.estado === "ACTIVADO";
          return (
            <div
              key={t.tipo}
              className="flex flex-col rounded-2xl border border-line bg-paper-2/40 p-5"
            >
              <div className="flex items-start justify-between gap-2">
                <span
                  className={`flex h-10 w-10 flex-none items-center justify-center rounded-xl ${
                    t.gratis
                      ? "bg-emerald-500/10 text-emerald-700"
                      : "bg-navy-900/[0.06] text-navy-800"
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
                    {t.icono}
                  </svg>
                </span>
                {inf ? (
                  <span
                    className={`inline-flex flex-none items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                      activado
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-amber-50 text-amber-700"
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        activado ? "bg-emerald-500" : "bg-amber-500"
                      }`}
                    />
                    {activado ? "Activado" : "Generado"}
                  </span>
                ) : (
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                    {t.gratis ? "Gratis" : "Pago"}
                  </span>
                )}
              </div>

              <h3 className="mt-3 font-display text-[15px] font-bold text-ink">
                {t.nombre}
              </h3>
              <p className="mt-1.5 flex-1 text-[12.5px] leading-relaxed text-muted">
                {t.desc}
              </p>

              <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
                {!informes ? (
                  <span className="text-[12px] text-muted">Cargando…</span>
                ) : !inf ? (
                  <button
                    type="button"
                    onClick={() => setConfirmar({ tipo: t.tipo, nombre: t.nombre })}
                    disabled={generando}
                    className="rounded-lg bg-emerald-600 px-4 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {generando ? "Generando…" : "Generar"}
                  </button>
                ) : (
                  <>
                    {inf.estado === "GENERADO" && (
                      <button
                        type="button"
                        onClick={() => activar(inf.id, t.nombre)}
                        disabled={ocupado === `act-${inf.id}`}
                        className="rounded-lg border border-emerald-300 px-4 py-2 text-[13px] font-semibold text-emerald-700 transition-colors hover:bg-emerald-50 disabled:opacity-50"
                      >
                        {ocupado === `act-${inf.id}` ? "Activando…" : "Activar"}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => descargar(inf, t.ext, t.nombre)}
                      disabled={ocupado === `dl-${inf.id}`}
                      className="rounded-lg border border-line bg-white px-4 py-2 text-[13px] font-semibold text-ink transition-colors hover:bg-paper-2 disabled:opacity-50"
                    >
                      {ocupado === `dl-${inf.id}` ? "Descargando…" : "Descargar"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmar({ tipo: t.tipo, nombre: t.nombre })}
                      disabled={generando}
                      className="rounded-lg px-3 py-2 text-[13px] font-medium text-muted transition-colors hover:text-ink disabled:opacity-50"
                    >
                      {generando ? "Regenerando…" : "Regenerar"}
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <ConfirmDialog
        abierto={confirmar !== null}
        tono="emerald"
        titulo="Generar informe"
        mensaje={
          <>
            ¿Estás seguro de generar el <strong>{confirmar?.nombre}</strong> para
            la empresa <strong>{empresaNombre}</strong>?
          </>
        }
        confirmarLabel="Generar"
        procesando={ocupado?.startsWith("gen-") ?? false}
        onConfirmar={() =>
          confirmar && generar(confirmar.tipo, confirmar.nombre)
        }
        onCancelar={() => setConfirmar(null)}
      />
    </section>
  );
}
