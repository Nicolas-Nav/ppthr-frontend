"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { sesionActiva } from "@/lib/auth";
import { DashboardResultados } from "@/components/resultados/DashboardResultados";

interface DiagnosticoCli {
  id: number;
  estado: "FORMULARIO" | "INICIADO" | "COMPLETADO";
  madurezGlobalPct: string | number | null;
  nivelGlobal: number | null;
  tokenContinuacion: string;
  fecha: string;
}
interface ClienteSuiteResp {
  empresa: {
    id: number;
    razonSocial: string;
    diagnosticos: DiagnosticoCli[];
  } | null;
}

export function MiDiagnostico() {
  const router = useRouter();
  const [csId] = useState<number | null>(() =>
    typeof window === "undefined"
      ? null
      : (sesionActiva()?.clienteSuiteId ?? null),
  );
  const [data, setData] = useState<ClienteSuiteResp | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [creando, setCreando] = useState(false);

  // Inicia una encuesta nueva para la empresa del cliente y lo lleva a responderla.
  // La empresa la deduce el backend del JWT (la ruta ya no recibe empresaId:
  // era pública y dejaba crear diagnósticos a nombre de empresas ajenas).
  const crear = async () => {
    if (!data?.empresa?.id) return;
    setCreando(true);
    setError(null);
    try {
      const diag = await api.post<{ tokenContinuacion: string }>(
        `/encuestas/iniciar`,
      );
      router.push(`/encuesta#${diag.tokenContinuacion}`);
    } catch {
      setError("No se pudo crear el diagnóstico. Intenta de nuevo.");
      setCreando(false);
    }
  };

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
  // Cualquier diagnóstico no completado (recién creado o a medias) → continuar.
  const enCurso = diags.find(
    (d) => d.estado === "INICIADO" || d.estado === "FORMULARIO",
  );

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
        // Se reusa el mismo dashboard de la pantalla de resultados, embebido en
        // la Suite (sin la barra superior pública ni el sidebar de categorías).
        <div className="mt-6">
          <DashboardResultados
            diagnosticoId={completado.tokenContinuacion}
            embebido
          />
        </div>
      )}

      {data && !completado && enCurso && (
        <section className="mt-6 max-w-xl rounded-2xl border border-line bg-white p-6">
          <p className="text-[15px] text-ink">
            Tienes un diagnóstico en curso.
          </p>
          <Link
            href={`/encuesta#${enCurso.tokenContinuacion}`}
            className="mt-4 inline-block rounded-xl bg-emerald-600 px-4 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-emerald-700"
          >
            Continuar mi diagnóstico →
          </Link>
        </section>
      )}

      {data && !completado && !enCurso && (
        <section className="mt-6 max-w-xl rounded-2xl border border-line bg-white p-6">
          <p className="text-[15px] font-semibold text-ink">
            Aún no tienes un diagnóstico de madurez.
          </p>
          <p className="mt-1 text-[13px] leading-relaxed text-muted">
            Responde el cuestionario para conocer el nivel de madurez de tu
            gestión de personas y recibir tu Informe Ejecutivo.
          </p>
          <button
            onClick={crear}
            disabled={creando}
            className="mt-4 inline-block rounded-xl bg-emerald-600 px-4 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
          >
            {creando ? "Creando…" : "Crear mi diagnóstico →"}
          </button>
        </section>
      )}
    </div>
  );
}
