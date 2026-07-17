"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { leerToken } from "@/lib/auth";
import type { TipoInforme, EstadoInforme } from "@/types";

const TIPOS: { tipo: TipoInforme; nombre: string; desc: string; ext: string }[] =
  [
    {
      tipo: "EJECUTIVO",
      nombre: "Informe Ejecutivo",
      desc: "Diagnóstico narrativo por las 8 categorías. Se activa solo (gratis).",
      ext: "pdf",
    },
    {
      tipo: "HOJA_RUTA",
      nombre: "Hoja de Ruta",
      desc: "Plan por etapas con plazos y responsables. Requiere activación (pago).",
      ext: "pptx",
    },
    {
      tipo: "GANTT",
      nombre: "Carta Gantt",
      desc: "Cronograma operativo del plan. Requiere activación (pago).",
      ext: "xlsx",
    },
  ];

interface InformeItem {
  id: number;
  tipo: TipoInforme;
  estado: EstadoInforme;
  fechaGeneracion: string;
}

function PanelInformesInner() {
  const params = useSearchParams();
  const diagnosticoId = Number(params.get("diagnostico")) || null;
  const empresa = params.get("empresa");

  const [informes, setInformes] = useState<InformeItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState<string | null>(null);

  // Se usa .then (no async/await) para que el setState quede claramente
  // diferido y no lo marque la regla set-state-in-effect al llamarlo en el
  // efecto de carga.
  const cargar = useCallback(() => {
    if (!diagnosticoId) return Promise.resolve();
    return api
      .get<InformeItem[]>(`/informes/diagnostico/${diagnosticoId}`)
      .then((data) => {
        setInformes(data);
        setError(null);
      })
      .catch(() => setError("No pudimos cargar los informes."));
  }, [diagnosticoId]);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  const generar = async (tipo: TipoInforme) => {
    setOcupado(`gen-${tipo}`);
    setError(null);
    try {
      await api.post(`/informes/diagnostico/${diagnosticoId}/${tipo}`);
      await cargar();
    } catch (err) {
      const motivo = err instanceof Error ? err.message : "";
      setError(
        motivo && !motivo.startsWith("Error ")
          ? motivo
          : "No se pudo generar el informe. Revisa el saldo de la API de IA.",
      );
    } finally {
      setOcupado(null);
    }
  };

  const activar = async (id: number) => {
    setOcupado(`act-${id}`);
    setError(null);
    try {
      await api.patch(`/informes/${id}/activar`);
      await cargar();
    } catch {
      setError("No se pudo activar el informe.");
    } finally {
      setOcupado(null);
    }
  };

  const descargar = async (inf: InformeItem, ext: string) => {
    setOcupado(`dl-${inf.id}`);
    setError(null);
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
      const nombre =
        cd.match(/filename="?([^"]+)"?/)?.[1] ?? `${inf.tipo}.${ext}`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = nombre;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setError("No se pudo descargar el informe.");
    } finally {
      setOcupado(null);
    }
  };

  if (!diagnosticoId)
    return (
      <p className="mt-8 max-w-xl text-sm leading-relaxed text-muted">
        Elige una empresa con encuesta completa desde{" "}
        <Link href="/empresas" className="font-semibold text-emerald-700 underline">
          Empresas
        </Link>{" "}
        (botón <strong>Informes</strong>) para generar, activar y descargar sus
        entregables.
      </p>
    );

  if (error && !informes)
    return <p className="mt-8 text-sm text-rose-600">{error}</p>;
  if (!informes)
    return <p className="mt-8 text-sm text-muted">Cargando informes…</p>;

  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-center gap-x-2 text-[13px] text-muted">
        {empresa && <span className="font-semibold text-ink">{empresa}</span>}
        <span>· Diagnóstico #{diagnosticoId}</span>
      </div>

      {error && <p className="mt-3 text-[13px] text-rose-600">{error}</p>}

      <div className="mt-5 grid gap-4 lg:grid-cols-3">
        {TIPOS.map((t) => {
          const inf = informes.find((i) => i.tipo === t.tipo);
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
                {!inf ? (
                  <button
                    type="button"
                    onClick={() => generar(t.tipo)}
                    disabled={generando}
                    className="rounded-lg bg-emerald-500 px-4 py-2 text-[13px] font-semibold text-navy-900 transition-colors hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {generando ? "Generando…" : "Generar"}
                  </button>
                ) : (
                  <>
                    {inf.estado === "GENERADO" && (
                      <button
                        type="button"
                        onClick={() => activar(inf.id)}
                        disabled={ocupado === `act-${inf.id}`}
                        className="rounded-lg border border-emerald-300 px-4 py-2 text-[13px] font-semibold text-emerald-700 transition-colors hover:bg-emerald-50 disabled:opacity-50"
                      >
                        {ocupado === `act-${inf.id}` ? "Activando…" : "Activar"}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => descargar(inf, t.ext)}
                      disabled={ocupado === `dl-${inf.id}`}
                      className="rounded-lg border border-line px-4 py-2 text-[13px] font-semibold text-ink transition-colors hover:bg-paper-2 disabled:opacity-50"
                    >
                      {ocupado === `dl-${inf.id}` ? "Descargando…" : "Descargar"}
                    </button>
                    <button
                      type="button"
                      onClick={() => generar(t.tipo)}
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
    </div>
  );
}

export function PanelInformes() {
  return (
    <Suspense
      fallback={<p className="mt-8 text-sm text-muted">Cargando informes…</p>}
    >
      <PanelInformesInner />
    </Suspense>
  );
}
