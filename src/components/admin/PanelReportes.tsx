"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";

interface Conteo {
  label: string;
  n: number;
}

interface Promedio {
  label: string;
  promedio: number;
}

interface Resumen {
  cartera: {
    totalEmpresas: number;
    totalClientesSuite: number;
    porTamano: Conteo[];
    porSector: Conteo[];
    porRubro: Conteo[];
    porRegion: Conteo[];
    serviciosContratados: Conteo[];
  };
  madurez: {
    diagnosticosCompletados: number;
    madurezGlobalPromedio: number | null;
    porNivel: { nivel: number; n: number }[];
    porDimension: { dimension: string; promedio: number }[];
    porSector: Promedio[];
    porTamano: Promedio[];
    evolucion: { mes: string; promedio: number }[];
  };
  conversion: {
    leads: number;
    diagnosticosIniciados: number;
    diagnosticosCompletados: number;
    tasaFinalizacion: number | null;
    conversionServicioPct: number | null;
    solicitudes: number;
    ingresosUf: number;
  };
}

function StatTile({
  label,
  valor,
  sub,
}: {
  label: string;
  valor: string;
  sub?: string;
}) {
  return (
    <div className="rounded-2xl border border-line bg-white px-4 py-3">
      <p className="text-[11px] uppercase tracking-wide text-muted">{label}</p>
      <p className="mt-1 text-2xl font-bold tabular-nums text-ink">{valor}</p>
      {sub && <p className="text-[12px] text-muted">{sub}</p>}
    </div>
  );
}

// Distribución por conteo: barra proporcional al mayor valor.
function BarrasConteo({ items }: { items: Conteo[] }) {
  const max = Math.max(1, ...items.map((i) => i.n));
  if (items.length === 0)
    return <p className="text-[13px] text-muted">Sin datos.</p>;
  return (
    <div className="space-y-2">
      {items.map((i) => (
        <div key={i.label} className="flex items-center gap-3">
          <span className="w-40 shrink-0 truncate text-[13px] text-copy" title={i.label}>
            {i.label}
          </span>
          <div className="h-2.5 flex-1 rounded-full bg-paper-2">
            <div
              className="h-full rounded-full bg-emerald-500"
              style={{ width: `${(i.n / max) * 100}%` }}
            />
          </div>
          <span className="w-6 shrink-0 text-right text-[13px] tabular-nums text-ink">
            {i.n}
          </span>
        </div>
      ))}
    </div>
  );
}

function tonoPct(p: number): string {
  if (p < 40) return "bg-rose-500";
  if (p < 70) return "bg-amber-500";
  return "bg-emerald-500";
}

// Barra de porcentaje 0-100 con semáforo (para dimensiones).
function BarrasPct({
  items,
}: {
  items: { label: string; pct: number }[];
}) {
  if (items.length === 0)
    return <p className="text-[13px] text-muted">Sin datos.</p>;
  return (
    <div className="space-y-2">
      {items.map((i) => (
        <div key={i.label} className="flex items-center gap-3">
          <span className="w-44 shrink-0 truncate text-[13px] text-copy" title={i.label}>
            {i.label}
          </span>
          <div className="h-2.5 flex-1 rounded-full bg-paper-2">
            <div
              className={`h-full rounded-full ${tonoPct(i.pct)}`}
              style={{ width: `${i.pct}%` }}
            />
          </div>
          <span className="w-10 shrink-0 text-right text-[13px] tabular-nums text-ink">
            {i.pct}%
          </span>
        </div>
      ))}
    </div>
  );
}

function Card({
  titulo,
  children,
}: {
  titulo: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-line bg-white p-5">
      <h2 className="mb-4 font-display text-lg font-bold text-ink">{titulo}</h2>
      {children}
    </section>
  );
}

export function PanelReportes() {
  const [data, setData] = useState<Resumen | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let vivo = true;
    api
      .get<Resumen>("/reportes/resumen")
      .then((d) => {
        if (vivo) setData(d);
      })
      .catch((e: unknown) => {
        if (vivo)
          setError(e instanceof Error ? e.message : "No se pudieron cargar los reportes.");
      });
    return () => {
      vivo = false;
    };
  }, []);

  if (error) return <p className="mt-8 text-sm text-rose-600">{error}</p>;
  if (!data) return <p className="mt-8 text-sm text-muted">Cargando reportes…</p>;

  const { cartera, madurez, conversion } = data;

  if (cartera.totalEmpresas === 0)
    return (
      <p className="mt-8 text-sm text-muted">
        Todavía no hay datos para reportar. Aparecerán cuando se registren empresas y diagnósticos.
      </p>
    );

  return (
    <div className="mt-8 space-y-8">
      <p className="text-[12px] text-muted">
        Datos agregados y anonimizados de toda la cartera · uso interno PPT HR (Ley 21.719).
      </p>

      {/* A. Cartera */}
      <div>
        <p className="dg-eyebrow mb-3 text-emerald-600">A · Cartera</p>
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="grid gap-3 sm:grid-cols-2">
            <StatTile label="Empresas" valor={String(cartera.totalEmpresas)} />
            <StatTile
              label="Clientes Suite"
              valor={String(cartera.totalClientesSuite)}
              sub="empresas que contrataron"
            />
          </div>
          <Card titulo="Por tamaño">
            <BarrasConteo items={cartera.porTamano} />
          </Card>
          <Card titulo="Por sector">
            <BarrasConteo items={cartera.porSector} />
          </Card>
          <Card titulo="Por rubro">
            <BarrasConteo items={cartera.porRubro} />
          </Card>
          <Card titulo="Por región">
            <BarrasConteo items={cartera.porRegion} />
          </Card>
          <Card titulo="Servicios contratados">
            <BarrasConteo items={cartera.serviciosContratados} />
          </Card>
        </div>
      </div>

      {/* B. Madurez agregada */}
      <div>
        <p className="dg-eyebrow mb-3 text-emerald-600">B · Madurez agregada</p>
        <div className="grid gap-4 lg:grid-cols-3">
          <StatTile
            label="Madurez global promedio"
            valor={madurez.madurezGlobalPromedio != null ? `${madurez.madurezGlobalPromedio}%` : "—"}
            sub={`${madurez.diagnosticosCompletados} diagnóstico${madurez.diagnosticosCompletados === 1 ? "" : "s"} completado${madurez.diagnosticosCompletados === 1 ? "" : "s"}`}
          />
          <div className="lg:col-span-2">
            <Card titulo="Empresas por nivel de madurez (1–5)">
              <BarrasConteo
                items={madurez.porNivel.map((x) => ({
                  label: `Nivel ${x.nivel}`,
                  n: x.n,
                }))}
              />
            </Card>
          </div>
          <div className="lg:col-span-3">
            <Card titulo="Madurez promedio por dimensión">
              <BarrasPct
                items={madurez.porDimension.map((d) => ({
                  label: d.dimension,
                  pct: d.promedio,
                }))}
              />
            </Card>
          </div>
          <Card titulo="Madurez por industria (sector)">
            <BarrasPct
              items={madurez.porSector.map((d) => ({
                label: d.label,
                pct: d.promedio,
              }))}
            />
          </Card>
          <Card titulo="Madurez por tamaño">
            <BarrasPct
              items={madurez.porTamano.map((d) => ({
                label: d.label,
                pct: d.promedio,
              }))}
            />
          </Card>
          <div className="lg:col-span-3">
            <Card titulo="Evolución de la madurez en el tiempo">
              {madurez.evolucion.length === 0 ? (
                <p className="text-[13px] text-muted">Sin datos.</p>
              ) : (
                <BarrasPct
                  items={madurez.evolucion.map((e) => ({
                    label: e.mes,
                    pct: e.promedio,
                  }))}
                />
              )}
              <p className="mt-3 text-[12px] text-muted">
                Promedio de madurez de los diagnósticos completados en cada mes. Una empresa puede rediagnosticarse, así que este historial crece con el tiempo.
              </p>
            </Card>
          </div>
        </div>
      </div>

      {/* F. Conversión */}
      <div>
        <p className="dg-eyebrow mb-3 text-emerald-600">F · Negocio y conversión</p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <StatTile label="Leads (empresas)" valor={String(conversion.leads)} />
          <StatTile
            label="Diagnósticos"
            valor={`${conversion.diagnosticosCompletados}/${conversion.diagnosticosIniciados}`}
            sub="completados / iniciados"
          />
          <StatTile
            label="Tasa de finalización"
            valor={conversion.tasaFinalizacion != null ? `${conversion.tasaFinalizacion}%` : "—"}
          />
          <StatTile
            label="Conversión a servicio"
            valor={conversion.conversionServicioPct != null ? `${conversion.conversionServicioPct}%` : "—"}
            sub="de los que completaron"
          />
          <StatTile
            label="Ingresos por servicios"
            valor={`${conversion.ingresosUf} UF`}
            sub={`${conversion.solicitudes} solicitud${conversion.solicitudes === 1 ? "" : "es"}`}
          />
        </div>
      </div>

      <p className="text-[12px] text-muted">
        Pendientes: brechas frecuentes (C), benchmarking (D), cumplimiento legal agregado (E) y uso del producto (G) — necesitan volumen o instrumentación de eventos. Ingreso recurrente (MRR) y retención en Acompañamiento quedan para cuando se modele la facturación recurrente.
      </p>
    </div>
  );
}
