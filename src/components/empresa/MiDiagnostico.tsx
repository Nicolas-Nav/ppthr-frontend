"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { sesionActiva } from "@/lib/auth";

interface DiagnosticoCli {
  id: number;
  estado: "FORMULARIO" | "INICIADO" | "COMPLETADO";
  madurezGlobalPct: string | number | null;
  nivelGlobal: number | null;
  tokenContinuacion: string;
  fecha: string;
}
interface ClienteSuiteResp {
  empresa: { razonSocial: string; diagnosticos: DiagnosticoCli[] } | null;
}

function fecha(iso: string) {
  return new Date(iso).toLocaleDateString("es-CL", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function MiDiagnostico() {
  const [csId] = useState<number | null>(() =>
    typeof window === "undefined" ? null : (sesionActiva()?.clienteSuiteId ?? null),
  );
  const [data, setData] = useState<ClienteSuiteResp | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!csId) return;
    let vivo = true;
    api
      .get<ClienteSuiteResp>(`/clientes-suite/${csId}`)
      .then((d) => {
        if (vivo) setData(d);
      })
      .catch(() => {
        if (vivo) setError("No pudimos cargar tu diagnóstico.");
      });
    return () => {
      vivo = false;
    };
  }, [csId]);

  const diags = data?.empresa?.diagnosticos ?? [];
  const completado = diags
    .filter((d) => d.estado === "COMPLETADO")
    .sort((a, b) => b.fecha.localeCompare(a.fecha))[0];
  const enCurso = diags.find((d) => d.estado === "INICIADO");

  return (
    <div className="px-4">
      <p className="text-[12.5px] text-muted">
        <Link href="/portada" className="hover:underline">
          Portada
        </Link>{" "}
        › Diagnóstico de Madurez
      </p>
      <header className="mt-3 dg-fade-up">
        <p className="dg-eyebrow text-emerald-600">Estrategia</p>
        <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-ink">
          Diagnóstico de Madurez
        </h1>
      </header>

      {error && <p className="mt-6 text-sm text-rose-600">{error}</p>}
      {!data && !error && (
        <p className="mt-6 text-sm text-muted">Cargando tu diagnóstico…</p>
      )}

      {data && completado && (
        <section className="mt-6 max-w-xl rounded-2xl border border-line bg-white p-6">
          <div className="flex items-end gap-6">
            <div>
              <p className="text-[11px] uppercase tracking-wide text-muted">
                Madurez global
              </p>
              <p className="mt-1 text-4xl font-bold tabular-nums text-ink">
                {completado.madurezGlobalPct != null
                  ? `${Math.round(Number(completado.madurezGlobalPct))}%`
                  : "—"}
              </p>
            </div>
            {completado.nivelGlobal != null && (
              <div>
                <p className="text-[11px] uppercase tracking-wide text-muted">
                  Nivel
                </p>
                <p className="mt-1 text-2xl font-bold text-emerald-700">
                  {completado.nivelGlobal}
                </p>
              </div>
            )}
          </div>
          <p className="mt-3 text-[13px] text-muted">
            Completado el {fecha(completado.fecha)}.
          </p>
          <Link
            href={`/resultados/${completado.tokenContinuacion}`}
            className="mt-5 inline-block rounded-xl bg-emerald-600 px-4 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-emerald-700"
          >
            Ver resultados completos →
          </Link>
        </section>
      )}

      {data && !completado && enCurso && (
        <section className="mt-6 max-w-xl rounded-2xl border border-line bg-white p-6">
          <p className="text-[15px] text-ink">Tienes un diagnóstico en curso.</p>
          <Link
            href={`/encuesta/${enCurso.tokenContinuacion}`}
            className="mt-4 inline-block rounded-xl bg-emerald-600 px-4 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-emerald-700"
          >
            Continuar mi diagnóstico →
          </Link>
        </section>
      )}

      {data && !completado && !enCurso && (
        <p className="mt-6 text-sm text-muted">
          Aún no registras un diagnóstico de madurez.
        </p>
      )}
    </div>
  );
}
