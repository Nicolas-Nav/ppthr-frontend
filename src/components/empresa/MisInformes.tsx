"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { leerToken, sesionActiva } from "@/lib/auth";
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
  const [informes, setInformes] = useState<InformeItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState<number | null>(null);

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
      {diagId && informes && informes.length === 0 && (
        <p className="mt-6 text-sm text-muted">
          Tus informes se están preparando. Te avisaremos por correo cuando estén
          listos.
        </p>
      )}

      {informes && informes.length > 0 && (
        <div className="mt-6 grid gap-4 lg:grid-cols-3">
          {TIPOS.map((t) => {
            const inf = informes.find((i) => i.tipo === t.tipo);
            if (!inf) return null;
            const descargable = t.tipo === "EJECUTIVO" || inf.estado === "ACTIVADO";
            return (
              <div
                key={t.tipo}
                className="flex flex-col rounded-2xl border border-line bg-white p-5"
              >
                <h3 className="font-display text-[15px] font-bold text-ink">
                  {t.nombre}
                </h3>
                <p className="mt-1.5 flex-1 text-[12.5px] leading-relaxed text-muted">
                  {t.desc}
                </p>
                <div className="mt-4">
                  {descargable ? (
                    <button
                      type="button"
                      onClick={() => descargar(inf, t.ext)}
                      disabled={ocupado === inf.id}
                      className="rounded-lg bg-emerald-600 px-4 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
                    >
                      {ocupado === inf.id ? "Descargando…" : "Descargar"}
                    </button>
                  ) : (
                    <span className="text-[12.5px] text-muted">
                      Disponible al contratar el plan.
                    </span>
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
