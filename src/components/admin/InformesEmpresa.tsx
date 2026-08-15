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
    desc: "Diagnóstico narrativo por las 8 dimensiones. Gratis, lo descarga el cliente desde sus resultados.",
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
    desc: "Plan por etapas en formato SMART. De pago: al generarlo se le manda por correo.",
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
    desc: "Cronograma operativo con cuadro de mando. De pago: al generarlo se le manda por correo.",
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
    // Regenerar reemplaza un informe que ya existe: el aviso no puede ser el
    // mismo que el de crearlo por primera vez.
    regenera: boolean;
  } | null>(null);

  // El admin ve y puede generar los 3 para cualquier empresa, sea Cliente Suite
  // o no: la Hoja de Ruta y la Carta Gantt se venden sueltas y se entregan por
  // correo al generarlas. `esCliente` solo cambia el texto de ayuda.
  const visibles = TIPOS;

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
          ? "Los 3 entregables. Al generar la Hoja de Ruta o la Carta Gantt se le mandan por correo."
          : "Los 3 entregables. Al generar la Hoja de Ruta o la Carta Gantt se le mandan por correo, aunque la empresa todavía no sea Cliente Suite."}
      </p>

      <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {visibles.map((t) => {
          const inf = informes?.find((i) => i.tipo === t.tipo);
          const generando = ocupado === `gen-${t.tipo}`;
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
                  <span className="inline-flex flex-none items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    Entregado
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
                    onClick={() =>
                      setConfirmar({
                        tipo: t.tipo,
                        nombre: t.nombre,
                        regenera: false,
                      })
                    }
                    disabled={generando}
                    className="rounded-lg bg-emerald-600 px-4 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {generando ? "Generando…" : "Generar"}
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => descargar(inf, t.ext, t.nombre)}
                      disabled={ocupado === `dl-${inf.id}`}
                      className="rounded-lg border border-line bg-white px-4 py-2 text-[13px] font-semibold text-ink transition-colors hover:bg-paper-2 disabled:opacity-50"
                    >
                      {ocupado === `dl-${inf.id}`
                        ? "Descargando…"
                        : "Descargar"}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmar({
                          tipo: t.tipo,
                          nombre: t.nombre,
                          regenera: true,
                        })
                      }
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
        titulo={confirmar?.regenera ? "Regenerar informe" : "Generar informe"}
        mensaje={
          <>
            <span className="block">
              Estás {confirmar?.regenera ? "regenerando" : "creando"} el
              documento <strong>{confirmar?.nombre}</strong> para la empresa{" "}
              <strong>{empresaNombre}</strong>.
            </span>
            <span className="mt-2 block text-[13px] text-muted">
              {confirmar?.regenera
                ? "Reemplaza el informe actual y se lo vuelve a mandar por correo a la empresa."
                : "Al crearlo se le manda por correo a la empresa con el archivo adjunto."}
            </span>
          </>
        }
        confirmarLabel={confirmar?.regenera ? "Regenerar" : "Generar"}
        procesando={ocupado?.startsWith("gen-") ?? false}
        onConfirmar={() =>
          confirmar && generar(confirmar.tipo, confirmar.nombre)
        }
        onCancelar={() => setConfirmar(null)}
      />
    </section>
  );
}
