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
    mrrUf: number;
    arrUf: number;
  };
  brechas: {
    top: Conteo[];
    porDimension: Conteo[];
    porSector: Conteo[];
    porTamano: Conteo[];
    costoDesordenClp: number;
  };
  benchmarking: {
    madurezPorSector: Promedio[];
    madurezPorTamano: Promedio[];
    percentilesPorDimension: {
      dimension: string;
      p25: number;
      p50: number;
      p75: number;
    }[];
  };
  cumplimiento: {
    pctConBrechasLegales: number | null;
    temasLegales: Conteo[];
    costoLegalClp: number;
  };
  uso: {
    tiempoPromedioMin: number | null;
    abandono: {
      sinResponder: number;
      porDimension: { dimension: string; cantidad: number }[];
    };
    porModulo: { modulo: string; etiqueta: string; aperturas: number }[];
  };
}

// Formatea CLP abreviado a millones ("$25,1M"), como en los informes.
function clpM(n: number): string {
  return "$" + (n / 1_000_000).toFixed(1).replace(".", ",") + "M";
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

  const { cartera, madurez, conversion, brechas, benchmarking, cumplimiento, uso } =
    data;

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
          <StatTile
            label="MRR (Acompañamiento)"
            valor={`${conversion.mrrUf} UF`}
            sub="ingreso recurrente mensual"
          />
          <StatTile
            label="ARR (proyección 12m)"
            valor={`${conversion.arrUf} UF`}
            sub="anual = MRR × 12"
          />
        </div>
      </div>

      {/* C. Brechas más frecuentes */}
      <div>
        <p className="dg-eyebrow mb-3 text-emerald-600">
          C · Brechas más frecuentes
        </p>
        <div className="grid gap-4 lg:grid-cols-3">
          <StatTile
            label="Costo del desorden (cartera)"
            valor={clpM(brechas.costoDesordenClp)}
            sub="exposición legal + rotación estimada"
          />
          <div className="lg:col-span-2">
            <Card titulo="Top brechas transversales">
              <BarrasConteo items={brechas.top} />
            </Card>
          </div>
          <Card titulo="Brechas por dimensión">
            <BarrasConteo items={brechas.porDimension} />
          </Card>
          <Card titulo="Brechas por industria (sector)">
            <BarrasConteo items={brechas.porSector} />
          </Card>
          <Card titulo="Brechas por tamaño">
            <BarrasConteo items={brechas.porTamano} />
          </Card>
        </div>
      </div>

      {/* D. Benchmarking */}
      <div>
        <p className="dg-eyebrow mb-3 text-emerald-600">D · Benchmarking</p>
        <Card titulo="Percentiles de madurez por dimensión (P25 · P50 · P75)">
          {benchmarking.percentilesPorDimension.length === 0 ? (
            <p className="text-[13px] text-muted">Sin datos.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[420px] text-sm">
                <thead>
                  <tr className="border-b border-line text-left text-[11px] uppercase tracking-wide text-muted">
                    <th className="py-2 pr-4 font-semibold">Dimensión</th>
                    <th className="py-2 pr-4 text-right font-semibold">P25</th>
                    <th className="py-2 pr-4 text-right font-semibold">P50</th>
                    <th className="py-2 text-right font-semibold">P75</th>
                  </tr>
                </thead>
                <tbody>
                  {benchmarking.percentilesPorDimension.map((d) => (
                    <tr key={d.dimension} className="border-b border-line last:border-0">
                      <td className="py-2 pr-4 text-[13px] text-copy">{d.dimension}</td>
                      <td className="py-2 pr-4 text-right tabular-nums text-ink">{d.p25}%</td>
                      <td className="py-2 pr-4 text-right tabular-nums text-ink">{d.p50}%</td>
                      <td className="py-2 text-right tabular-nums text-ink">{d.p75}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="mt-3 text-[12px] text-muted">
            Dónde está una empresa respecto al 25/50/75% de la cartera en cada
            dimensión. Confiable con más datos por industria y tamaño.
          </p>
        </Card>
      </div>

      {/* E. Cumplimiento legal */}
      <div>
        <p className="dg-eyebrow mb-3 text-emerald-600">
          E · Cumplimiento y orden legal
        </p>
        <div className="grid gap-4 lg:grid-cols-3">
          <StatTile
            label="Empresas con brechas legales"
            valor={
              cumplimiento.pctConBrechasLegales != null
                ? `${cumplimiento.pctConBrechasLegales}%`
                : "—"
            }
            sub="de las que completaron el diagnóstico"
          />
          <StatTile
            label="Costo del desorden legal"
            valor={clpM(cumplimiento.costoLegalClp)}
            sub="exposición a multas DT (agregado)"
          />
          <div className="lg:col-span-3">
            <Card titulo="Temas legales más recurrentes">
              <BarrasConteo items={cumplimiento.temasLegales} />
            </Card>
          </div>
        </div>
      </div>

      {/* G. Uso del producto */}
      <div>
        <p className="dg-eyebrow mb-3 text-emerald-600">G · Uso del producto</p>
        <div className="grid gap-3 lg:grid-cols-3">
          <StatTile
            label="Tiempo promedio del diagnóstico"
            valor={
              uso.tiempoPromedioMin != null ? `${uso.tiempoPromedioMin} min` : "—"
            }
            sub="desde que se inicia hasta finalizar"
          />
          <StatTile
            label="Diagnósticos abandonados"
            valor={String(
              uso.abandono.sinResponder +
                uso.abandono.porDimension.reduce((s, d) => s + d.cantidad, 0),
            )}
            sub={`${uso.abandono.sinResponder} sin ninguna respuesta`}
          />
          <div className="lg:col-span-3 grid gap-3 lg:grid-cols-2">
            <Card titulo="Abandono por dimensión (última respondida)">
              <BarrasConteo
                items={uso.abandono.porDimension.map((d) => ({
                  label: d.dimension,
                  n: d.cantidad,
                }))}
              />
            </Card>
            <Card titulo="Aperturas por módulo de la Suite">
              <BarrasConteo
                items={uso.porModulo.map((m) => ({
                  label: m.etiqueta,
                  n: m.aperturas,
                }))}
              />
            </Card>
          </div>
        </div>
      </div>

      <p className="text-[12px] text-muted">
        El benchmarking (D) y las brechas (C) ganan confiabilidad con más volumen
        de cartera. El uso por módulo (G) se registra desde que un cliente Suite
        abre cada sección, así que se irá poblando con la actividad real.
      </p>
    </div>
  );
}
