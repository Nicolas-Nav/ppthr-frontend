"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { leerToken, sesionActiva } from "@/lib/auth";
import { useToast } from "@/components/ui/Toast";
import type { TipoInforme, EstadoInforme } from "@/types";

const TIPOS: { tipo: TipoInforme; nombre: string; desc: string; ext: string }[] = [
  { tipo: "EJECUTIVO", nombre: "Informe Ejecutivo", desc: "Diagnóstico narrativo por las 8 categorías.", ext: "pdf" },
  { tipo: "HOJA_RUTA", nombre: "Hoja de Ruta", desc: "Plan por etapas con plazos y responsables.", ext: "pptx" },
  { tipo: "GANTT", nombre: "Carta Gantt", desc: "Cronograma operativo del plan.", ext: "xlsx" },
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

export function MisInformes() {
  const [csId] = useState<number | null>(() =>
    typeof window === "undefined" ? null : (sesionActiva()?.clienteSuiteId ?? null),
  );
  const [diagId, setDiagId] = useState<number | null | undefined>(undefined);
  const [diagToken, setDiagToken] = useState<string | null>(null);
  const [informes, setInformes] = useState<InformeItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState<number | null>(null);
  const [solicitando, setSolicitando] = useState(false);
  const [solicitado, setSolicitado] = useState(false);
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
      const nombre = cd.match(/filename="?([^"]+)"?/)?.[1] ?? `${inf.tipo}.${ext}`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = nombre;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setError("No se pudo descargar el informe (¿está activado?).");
    } finally {
      setOcupado(null);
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
      toast.exito("Solicitud enviada. Te contactaremos para coordinar el Plan de acción.");
    } catch {
      toast.error("No pudimos registrar tu solicitud. Intenta de nuevo.");
    } finally {
      setSolicitando(false);
    }
  };

  return (
    <div className="px-4">
      <p className="text-[12.5px] text-muted">
        <Link href="/portada" className="hover:underline">
          Portada
        </Link>{" "}
        › Mis Informes
      </p>
      <header className="mt-3 dg-fade-up">
        <p className="dg-eyebrow text-emerald-600">Estrategia</p>
        <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-ink">
          Mis Informes
        </h1>
      </header>

      {error && <p className="mt-6 text-sm text-rose-600">{error}</p>}
      {diagId === undefined && !error && (
        <p className="mt-6 text-sm text-muted">Cargando…</p>
      )}
      {diagId === null && (
        <p className="mt-6 text-sm text-muted">
          Tus informes aparecerán cuando completes tu diagnóstico de madurez.
        </p>
      )}
      {diagId && !informes && !error && (
        <p className="mt-6 text-sm text-muted">Cargando informes…</p>
      )}

      {diagId && informes && (
        <div className="mt-6 grid gap-4 lg:grid-cols-3">
          {TIPOS.map((t) => {
            const inf = informes.find((i) => i.tipo === t.tipo);
            const esPago = t.tipo !== "EJECUTIVO";
            const descargable = !!inf && (!esPago || inf.estado === "ACTIVADO");
            return (
              <div
                key={t.tipo}
                className="flex flex-col rounded-2xl border border-line bg-white p-5"
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-display text-[15px] font-bold text-ink">
                    {t.nombre}
                  </h3>
                  {esPago && !descargable && (
                    <span className="shrink-0 rounded-full bg-paper-2 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted">
                      Plan · 1 UF
                    </span>
                  )}
                </div>
                <p className="mt-1.5 flex-1 text-[12.5px] leading-relaxed text-muted">
                  {t.desc}
                </p>
                <div className="mt-4">
                  {descargable ? (
                    <button
                      type="button"
                      onClick={() => descargar(inf!, t.ext)}
                      disabled={ocupado === inf!.id}
                      className="rounded-lg bg-emerald-600 px-4 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
                    >
                      {ocupado === inf!.id ? "Descargando…" : "Descargar"}
                    </button>
                  ) : t.tipo === "EJECUTIVO" ? (
                    <span className="text-[12.5px] text-muted">
                      Se está preparando. Te avisaremos por correo.
                    </span>
                  ) : solicitado ? (
                    <span className="text-[12.5px] font-medium text-emerald-700">
                      Solicitud enviada. Te contactaremos para coordinar.
                    </span>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={solicitarPlan}
                        disabled={solicitando || !diagToken}
                        className="rounded-lg border border-navy-700 px-4 py-2 text-[13px] font-semibold text-navy-800 transition-colors hover:bg-navy-900 hover:text-white disabled:opacity-50"
                      >
                        {solicitando ? "Enviando…" : "Solicitar plan"}
                      </button>
                      <p className="mt-2 text-[11.5px] leading-relaxed text-muted">
                        Se desbloquea al contratar el Plan de acción (incluye Hoja
                        de Ruta y Carta Gantt).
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
