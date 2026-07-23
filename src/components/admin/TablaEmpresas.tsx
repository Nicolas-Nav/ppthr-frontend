"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";

interface DiagnosticoAdmin {
  id: number;
  estado: "FORMULARIO" | "INICIADO" | "COMPLETADO";
  madurezGlobalPct: string | number | null;
  nivelGlobal: number | null;
  createdAt: string;
}

interface EmpresaAdmin {
  id: number;
  razonSocial: string;
  rut: string;
  tamano: string;
  sector: string;
  rubro: string;
  nTrabajadores: number;
  contacto: string;
  correo: string;
  region: string;
  createdAt: string;
  diagnosticos: DiagnosticoAdmin[];
}

const PAGINA_SIZE = 6;

type Tono = "emerald" | "amber" | "muted";
const TONO_CHIP: Record<Tono, string> = {
  emerald: "bg-emerald-50 text-emerald-700",
  amber: "bg-amber-50 text-amber-700",
  muted: "bg-paper-2 text-muted",
};

// Estado de la empresa según sus diagnósticos (TODO del componente original):
// completada > incompleta > solo interesado.
function estadoDe(diagnosticos: DiagnosticoAdmin[]): {
  label: string;
  tono: Tono;
} {
  if (diagnosticos.some((d) => d.estado === "COMPLETADO"))
    return { label: "Encuesta completa", tono: "emerald" };
  if (diagnosticos.some((d) => d.estado === "INICIADO"))
    return { label: "Encuesta incompleta", tono: "amber" };
  return { label: "Interesado", tono: "muted" };
}

function ultimaMadurez(diagnosticos: DiagnosticoAdmin[]): number | null {
  const completados = diagnosticos
    .filter((d) => d.estado === "COMPLETADO" && d.madurezGlobalPct != null)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return completados.length
    ? Math.round(Number(completados[0].madurezGlobalPct))
    : null;
}

// Id del último diagnóstico COMPLETADO (los informes se generan sobre uno
// completado); null si la empresa aún no completó ninguno.
function ultimoCompletadoId(diagnosticos: DiagnosticoAdmin[]): number | null {
  const completados = diagnosticos
    .filter((d) => d.estado === "COMPLETADO")
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return completados.length ? completados[0].id : null;
}

function fecha(iso: string): string {
  return new Date(iso).toLocaleDateString("es-CL", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function TablaEmpresas() {
  const [empresas, setEmpresas] = useState<EmpresaAdmin[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pagina, setPagina] = useState(0);

  useEffect(() => {
    let vivo = true;
    api
      .get<EmpresaAdmin[]>("/empresas")
      .then((data) => {
        if (vivo) setEmpresas(data);
      })
      .catch(() => {
        if (vivo) setError("No pudimos cargar las empresas.");
      });
    return () => {
      vivo = false;
    };
  }, []);

  if (error) return <p className="mt-6 text-sm text-rose-600">{error}</p>;
  if (!empresas)
    return <p className="mt-6 text-sm text-muted">Cargando empresas…</p>;

  if (empresas.length === 0)
    return <p className="mt-6 text-sm text-muted">Todavía no hay empresas.</p>;

  const completas = empresas.filter((e) =>
    e.diagnosticos.some((d) => d.estado === "COMPLETADO"),
  ).length;

  const totalPaginas = Math.ceil(empresas.length / PAGINA_SIZE);
  const paginaActual = Math.min(pagina, totalPaginas - 1);
  const visibles = empresas.slice(
    paginaActual * PAGINA_SIZE,
    paginaActual * PAGINA_SIZE + PAGINA_SIZE,
  );

  return (
    <div className="mt-6">
      <p className="mb-4 text-[13px] text-muted">
        {empresas.length} empresa{empresas.length === 1 ? "" : "s"} · {completas}{" "}
        con encuesta completa
      </p>
      <div className="overflow-x-auto rounded-2xl border border-line bg-white">
        <table className="w-full min-w-[760px] text-sm">
          <thead>
            <tr className="border-b border-line bg-paper-2 text-left text-[11px] uppercase tracking-wide text-muted">
              <th className="px-4 py-3 font-semibold">Empresa</th>
              <th className="px-4 py-3 font-semibold">Tamaño</th>
              <th className="px-4 py-3 font-semibold">Sector</th>
              <th className="px-4 py-3 font-semibold">Contacto</th>
              <th className="px-4 py-3 text-center font-semibold">Estado</th>
              <th className="px-4 py-3 text-right font-semibold">Madurez</th>
              <th className="px-4 py-3 font-semibold">Fecha</th>
              <th className="px-4 py-3 text-center font-semibold">Informes</th>
              <th className="px-4 py-3 text-center font-semibold">Ficha</th>
            </tr>
          </thead>
          <tbody>
            {visibles.map((e) => {
              const estado = estadoDe(e.diagnosticos);
              const madurez = ultimaMadurez(e.diagnosticos);
              const completadoId = ultimoCompletadoId(e.diagnosticos);
              return (
                <tr
                  key={e.id}
                  className="border-b border-line transition-colors last:border-0 hover:bg-paper/50"
                >
                  <td className="px-4 py-3">
                    <Link
                      href={`/empresas/${e.id}`}
                      className="font-semibold text-ink underline-offset-2 hover:text-emerald-700 hover:underline"
                    >
                      {e.razonSocial}
                    </Link>
                    <div className="text-[12px] text-muted">{e.rut}</div>
                  </td>
                  <td className="px-4 py-3 text-copy">{e.tamano}</td>
                  <td className="px-4 py-3 text-copy">{e.sector}</td>
                  <td className="px-4 py-3">
                    <div className="text-copy">{e.contacto}</div>
                    <div className="text-[12px] text-muted">{e.correo}</div>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span
                      className={`inline-block rounded-full px-2.5 py-1 text-[12px] font-semibold ${TONO_CHIP[estado.tono]}`}
                    >
                      {estado.label}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-semibold tabular-nums text-ink">
                    {madurez != null ? `${madurez}%` : "—"}
                  </td>
                  <td className="px-4 py-3 text-[12px] tabular-nums text-muted">
                    {fecha(e.createdAt)}
                  </td>
                  <td className="px-4 py-3 text-center">
                    {completadoId ? (
                      <Link
                        href={`/informes?diagnostico=${completadoId}&empresa=${encodeURIComponent(e.razonSocial)}`}
                        className="inline-flex rounded-lg bg-emerald-50 px-3 py-1.5 text-[12px] font-semibold text-emerald-700 transition-colors hover:bg-emerald-100"
                      >
                        Informes
                      </Link>
                    ) : (
                      <span className="text-[12px] text-muted">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <Link
                      href={`/empresas/${e.id}`}
                      title="Ver ficha y datos de la empresa"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-[12px] font-semibold text-ink transition-colors hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={1.7}
                        className="h-4 w-4"
                        aria-hidden="true"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M15 9h3.75M15 12h3.75M15 15h3.75M4.5 19.5h15a2.25 2.25 0 0 0 2.25-2.25V6.75A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25v10.5A2.25 2.25 0 0 0 4.5 19.5Zm6-10.125a1.875 1.875 0 1 1-3.75 0 1.875 1.875 0 0 1 3.75 0ZM10.5 15.75a3 3 0 0 0-6 0v.75h6v-.75Z"
                        />
                      </svg>
                      Ver ficha
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {totalPaginas > 1 && (
        <div className="mt-4 flex items-center justify-end gap-3 text-[13px]">
          <span className="text-muted">
            Página {paginaActual + 1} de {totalPaginas}
          </span>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setPagina((p) => Math.max(0, p - 1))}
              disabled={paginaActual === 0}
              className="rounded-lg border border-line px-3 py-1.5 font-medium text-ink transition-colors hover:bg-paper-2 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Anterior
            </button>
            <button
              type="button"
              onClick={() =>
                setPagina((p) => Math.min(totalPaginas - 1, p + 1))
              }
              disabled={paginaActual >= totalPaginas - 1}
              className="rounded-lg border border-line px-3 py-1.5 font-medium text-ink transition-colors hover:bg-paper-2 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Siguiente
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
