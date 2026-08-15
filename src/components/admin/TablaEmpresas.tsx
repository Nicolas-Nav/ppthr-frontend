"use client";

import { useEffect, useMemo, useState } from "react";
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
  // Solo el id: el listado únicamente necesita saber si contrató, no sus datos.
  clienteSuite: { id: number } | null;
}

const PAGINA_SIZE = 10;

type Tono = "emerald" | "amber" | "muted";
const TONO_DOT: Record<Tono, string> = {
  emerald: "bg-emerald-500",
  amber: "bg-amber-500",
  muted: "bg-navy-700/40",
};
const TONO_CHIP: Record<Tono, string> = {
  emerald: "bg-emerald-50 text-emerald-700",
  amber: "bg-amber-50 text-amber-700",
  muted: "bg-paper-2 text-muted",
};
const TONO_AVATAR: Record<Tono, string> = {
  emerald: "bg-emerald-500",
  amber: "bg-amber-500",
  muted: "bg-navy-700",
};

// Estado de la empresa según sus diagnósticos:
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

function fecha(iso: string): string {
  return new Date(iso).toLocaleDateString("es-CL", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function inicialDe(razonSocial: string): string {
  return razonSocial.trim().charAt(0).toUpperCase() || "?";
}

const ESTADOS_FILTRO: { tono: Tono; label: string }[] = [
  { tono: "emerald", label: "Encuesta completa" },
  { tono: "amber", label: "Encuesta incompleta" },
  { tono: "muted", label: "Interesado" },
];

const selectCls =
  "rounded-xl border border-line bg-white px-3.5 py-2.5 text-[13.5px] text-ink outline-none transition-colors focus:border-emerald-500";

export function TablaEmpresas() {
  const [empresas, setEmpresas] = useState<EmpresaAdmin[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pagina, setPagina] = useState(0);
  const [busqueda, setBusqueda] = useState("");
  const [filtroSector, setFiltroSector] = useState("");
  const [filtroTamano, setFiltroTamano] = useState("");
  const [filtroEstado, setFiltroEstado] = useState<Tono | "">("");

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

  // Vuelve a la primera página cada vez que cambia algún filtro, para no
  // quedar en una página que ya no existe para el nuevo resultado. Se ajusta
  // durante el render (patrón recomendado por React) en vez de un efecto.
  const filtroActual = `${busqueda}|${filtroSector}|${filtroTamano}|${filtroEstado}`;
  const [filtroPrevio, setFiltroPrevio] = useState(filtroActual);
  if (filtroActual !== filtroPrevio) {
    setFiltroPrevio(filtroActual);
    setPagina(0);
  }

  const resumen = useMemo(() => {
    if (!empresas) return null;
    let completas = 0;
    let incompletas = 0;
    let interesados = 0;
    for (const e of empresas) {
      const tono = estadoDe(e.diagnosticos).tono;
      if (tono === "emerald") completas += 1;
      else if (tono === "amber") incompletas += 1;
      else interesados += 1;
    }
    return { total: empresas.length, completas, incompletas, interesados };
  }, [empresas]);

  const sectoresPresentes = useMemo(
    () => [...new Set((empresas ?? []).map((e) => e.sector))].sort(),
    [empresas],
  );
  const tamanosPresentes = useMemo(
    () => [...new Set((empresas ?? []).map((e) => e.tamano))].sort(),
    [empresas],
  );

  const filtradas = useMemo(() => {
    if (!empresas) return [];
    const q = busqueda.trim().toLowerCase();
    return empresas.filter((e) => {
      if (
        q &&
        !e.razonSocial.toLowerCase().includes(q) &&
        !e.contacto.toLowerCase().includes(q)
      )
        return false;
      if (filtroSector && e.sector !== filtroSector) return false;
      if (filtroTamano && e.tamano !== filtroTamano) return false;
      if (filtroEstado && estadoDe(e.diagnosticos).tono !== filtroEstado)
        return false;
      return true;
    });
  }, [empresas, busqueda, filtroSector, filtroTamano, filtroEstado]);

  const hayFiltrosActivos =
    !!busqueda || !!filtroSector || !!filtroTamano || !!filtroEstado;

  function limpiarFiltros() {
    setBusqueda("");
    setFiltroSector("");
    setFiltroTamano("");
    setFiltroEstado("");
  }

  if (error) return <p className="mt-6 text-sm text-rose-600">{error}</p>;
  if (!empresas)
    return <p className="mt-6 text-sm text-muted">Cargando empresas…</p>;

  if (empresas.length === 0)
    return <p className="mt-6 text-sm text-muted">Todavía no hay empresas.</p>;

  const totalPaginas = Math.max(1, Math.ceil(filtradas.length / PAGINA_SIZE));
  const paginaActual = Math.min(pagina, totalPaginas - 1);
  const visibles = filtradas.slice(
    paginaActual * PAGINA_SIZE,
    paginaActual * PAGINA_SIZE + PAGINA_SIZE,
  );

  return (
    <div className="mt-6">
      {/* Resumen */}
      {resumen && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            {
              label: "Empresas",
              valor: resumen.total,
              accent: "bg-navy-700",
              bg: "bg-paper-2",
              text: "text-ink",
            },
            {
              label: "Encuesta completa",
              valor: resumen.completas,
              accent: "bg-emerald-500",
              bg: "bg-emerald-50",
              text: "text-emerald-700",
            },
            {
              label: "Encuesta incompleta",
              valor: resumen.incompletas,
              accent: "bg-amber-500",
              bg: "bg-amber-50",
              text: "text-amber-700",
            },
            {
              label: "Interesados",
              valor: resumen.interesados,
              accent: "bg-navy-700/50",
              bg: "bg-paper-2",
              text: "text-ink",
            },
          ].map((k, i) => (
            <div
              key={k.label}
              className={`dg-fade-up rounded-2xl border border-line p-4 ${k.bg}`}
              style={{ animationDelay: `${i * 0.06}s` }}
            >
              <span className={`block h-1 w-8 rounded-full ${k.accent}`} />
              <p
                className={`mt-3 font-display text-2xl font-bold tabular-nums ${k.text}`}
              >
                {k.valor}
              </p>
              <p className="mt-0.5 text-[12.5px] font-medium text-muted">
                {k.label}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Búsqueda y filtros */}
      <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <svg
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por empresa o contacto…"
            className="w-full rounded-xl border border-line bg-white py-2.5 pl-10 pr-3.5 text-[13.5px] text-ink outline-none transition-colors placeholder:text-muted focus:border-emerald-500"
          />
        </div>

        <div className="flex flex-wrap gap-2.5">
          <select
            value={filtroSector}
            onChange={(e) => setFiltroSector(e.target.value)}
            className={selectCls}
          >
            <option value="">Todos los sectores</option>
            {sectoresPresentes.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={filtroTamano}
            onChange={(e) => setFiltroTamano(e.target.value)}
            className={selectCls}
          >
            <option value="">Todos los tamaños</option>
            {tamanosPresentes.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            value={filtroEstado}
            onChange={(e) => setFiltroEstado(e.target.value as Tono | "")}
            className={selectCls}
          >
            <option value="">Todos los estados</option>
            {ESTADOS_FILTRO.map((es) => (
              <option key={es.tono} value={es.tono}>
                {es.label}
              </option>
            ))}
          </select>

          {hayFiltrosActivos && (
            <button
              type="button"
              onClick={limpiarFiltros}
              className="rounded-xl border border-line px-3.5 py-2.5 text-[13.5px] font-semibold text-muted transition-colors hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700"
            >
              Limpiar filtros
            </button>
          )}
        </div>
      </div>

      {hayFiltrosActivos && (
        <p className="mt-3 text-[13px] text-muted">
          {filtradas.length} resultado{filtradas.length === 1 ? "" : "s"} de{" "}
          {empresas.length} empresas
        </p>
      )}

      {filtradas.length === 0 ? (
        <div className="mt-5 flex flex-col items-center gap-2 rounded-2xl border border-line bg-white px-6 py-14 text-center">
          <p className="font-display text-[15px] font-semibold text-ink">
            No encontramos empresas con esos filtros
          </p>
          <p className="text-[13px] text-muted">
            Prueba con otro término de búsqueda o quita algún filtro.
          </p>
          <button
            type="button"
            onClick={limpiarFiltros}
            className="mt-2 text-[13px] font-semibold text-emerald-700 underline underline-offset-2 hover:text-emerald-600"
          >
            Limpiar filtros
          </button>
        </div>
      ) : (
        <>
          {/* Tabla */}
          <div className="dg-fade-up mt-5 overflow-hidden rounded-2xl border border-line bg-white">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-sm">
                <thead>
                  <tr className="bg-navy-900 text-left text-[11px] uppercase tracking-wide text-ondark-soft">
                    <th className="px-5 py-3.5 font-semibold">Empresa</th>
                    <th className="px-4 py-3.5 font-semibold">Tamaño</th>
                    <th className="px-4 py-3.5 font-semibold">Sector</th>
                    <th className="px-4 py-3.5 font-semibold">Contacto</th>
                    <th className="px-4 py-3.5 font-semibold">Estado</th>
                    <th className="px-4 py-3.5 font-semibold">Cliente</th>
                    <th className="px-4 py-3.5 font-semibold">Madurez</th>
                    <th className="px-4 py-3.5 font-semibold">Fecha</th>
                    <th className="px-4 py-3.5 text-center font-semibold">
                      Ficha
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {visibles.map((e, i) => {
                    const estado = estadoDe(e.diagnosticos);
                    const madurez = ultimaMadurez(e.diagnosticos);
                    return (
                      <tr
                        key={e.id}
                        className="dg-fade-up border-b border-line transition-colors last:border-0 hover:bg-paper-2/60"
                        style={{ animationDelay: `${i * 0.04}s` }}
                      >
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <span
                              className={`flex h-9 w-9 flex-none items-center justify-center rounded-xl font-display text-[13px] font-bold text-white ${TONO_AVATAR[estado.tono]}`}
                            >
                              {inicialDe(e.razonSocial)}
                            </span>
                            {/* Tope de 22 caracteres: sin él, una razón social larga
                            ensancha la tabla y empuja la página hacia la
                            derecha. El nombre completo queda en el title. */}
                            <div className="min-w-0 max-w-[22ch]">
                              <Link
                                href={`/empresas/${e.id}`}
                                title={e.razonSocial}
                                className="block truncate font-semibold text-ink underline-offset-2 hover:text-emerald-700 hover:underline"
                              >
                                {e.razonSocial}
                              </Link>
                              <div className="truncate text-[12px] text-muted">
                                {e.rut}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-copy">{e.tamano}</td>
                        <td className="px-4 py-3.5 text-copy">{e.sector}</td>
                        <td className="px-4 py-3.5">
                          <div className="text-copy">{e.contacto}</div>
                          <div className="text-[12px] text-muted">
                            {e.correo}
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-semibold ${TONO_CHIP[estado.tono]}`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${TONO_DOT[estado.tono]}`}
                            />
                            {estado.label}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          {e.clienteSuite ? (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-navy-900/[0.06] px-2.5 py-1 text-[12px] font-semibold text-navy-800">
                              <svg
                                className="h-3 w-3"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth={2.4}
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden
                              >
                                <path d="m5 12 5 5L20 7" />
                              </svg>
                              Suite
                            </span>
                          ) : (
                            <span className="text-[12px] text-muted">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          {madurez != null ? (
                            <div className="flex items-center gap-2">
                              <span className="h-1.5 w-14 overflow-hidden rounded-full bg-paper-2">
                                <span
                                  className="block h-full rounded-full bg-gradient-to-r from-emerald-600 to-emerald-400"
                                  style={{ width: `${madurez}%` }}
                                />
                              </span>
                              <span className="font-display text-[13px] font-bold tabular-nums text-emerald-700">
                                {madurez}%
                              </span>
                            </div>
                          ) : (
                            <span className="text-muted">s/d</span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-[12px] tabular-nums text-muted">
                          {fecha(e.createdAt)}
                        </td>
                        <td className="px-4 py-3.5 text-center">
                          <Link
                            href={`/empresas/${e.id}`}
                            title="Ver ficha y datos de la empresa"
                            className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-[12px] font-semibold text-ink transition-colors hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700"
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
                  className="rounded-lg border border-line px-3 py-1.5 font-medium text-ink transition-colors hover:border-emerald-300 hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-line disabled:hover:bg-transparent"
                >
                  Anterior
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setPagina((p) => Math.min(totalPaginas - 1, p + 1))
                  }
                  disabled={paginaActual >= totalPaginas - 1}
                  className="rounded-lg border border-line px-3 py-1.5 font-medium text-ink transition-colors hover:border-emerald-300 hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-line disabled:hover:bg-transparent"
                >
                  Siguiente
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
