"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { leerToken } from "@/lib/auth";
import { useToast } from "@/components/ui/Toast";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import type { TipoInforme, EstadoInforme } from "@/types";

const TIPOS: {
  tipo: TipoInforme;
  nombre: string;
  desc: string;
  ext: string;
  gratis: boolean;
}[] = [
  {
    tipo: "EJECUTIVO",
    nombre: "Informe Ejecutivo",
    desc: "Diagnóstico narrativo por las 8 dimensiones. Gratis, se activa solo.",
    ext: "pdf",
    gratis: true,
  },
  {
    tipo: "HOJA_RUTA",
    nombre: "Hoja de Ruta",
    desc: "Plan por etapas en formato SMART. Requiere activación (pago).",
    ext: "pptx",
    gratis: false,
  },
  {
    tipo: "GANTT",
    nombre: "Carta Gantt",
    desc: "Cronograma operativo con cuadro de mando. Requiere activación (pago).",
    ext: "xlsx",
    gratis: false,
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
      await api.post(`/informes/diagnostico/${diagnosticoId}/${tipo}`);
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
      const base = process.env.NEXT_PUBLIC_API_URL ?? "/api";
      const token = leerToken();
      const res = await fetch(`${base}/informes/${inf.id}/descargar`, {
        method: "POST",
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          "ngrok-skip-browser-warning": "true",
        },
      });
      if (!res.ok) throw new Error();
      const blob = await res.blob();
      const cd = res.headers.get("Content-Disposition") ?? "";
      const archivo =
        cd.match(/filename="?([^"]+)"?/)?.[1] ?? `${inf.tipo}.${ext}`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = archivo;
      a.click();
      URL.revokeObjectURL(url);
      toast.exito(`Descargando ${nombre}.`);
    } catch {
      toast.error("No se pudo descargar el informe.");
    } finally {
      setOcupado(null);
    }
  };

  return (
    <section className="mt-8">
      <h2 className="font-display text-lg font-bold text-ink">Informes</h2>
      <p className="mt-1 text-[13px] text-muted">
        {esCliente
          ? "Los 3 entregables: Informe Ejecutivo (gratis), Hoja de Ruta y Carta Gantt."
          : "Informe Ejecutivo (gratuito). Los otros dos se habilitan al pasar a Cliente Suite."}
      </p>

      <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {visibles.map((t) => {
          const inf = informes?.find((i) => i.tipo === t.tipo);
          const generando = ocupado === `gen-${t.tipo}`;
          return (
            <div
              key={t.tipo}
              className="flex flex-col rounded-2xl border border-line bg-white p-5"
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-display text-[15px] font-bold text-ink">
                  {t.nombre}
                </h3>
                {inf && (
                  <span
                    className={`flex-none rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      inf.estado === "ACTIVADO"
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-amber-50 text-amber-700"
                    }`}
                  >
                    {inf.estado === "ACTIVADO" ? "Activado" : "Generado"}
                  </span>
                )}
              </div>
              <p className="mt-1.5 flex-1 text-[12.5px] leading-relaxed text-muted">
                {t.desc}
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
                {!informes ? (
                  <span className="text-[12px] text-muted">Cargando…</span>
                ) : !inf ? (
                  <button
                    type="button"
                    onClick={() => setConfirmar({ tipo: t.tipo, nombre: t.nombre })}
                    disabled={generando}
                    className="rounded-lg bg-emerald-600 px-4 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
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
                      className="rounded-lg border border-line px-4 py-2 text-[13px] font-semibold text-ink transition-colors hover:bg-paper-2 disabled:opacity-50"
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
