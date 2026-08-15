import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { RadarDiagnostico } from "@/components/brand/RadarDiagnostico";
import { DimensionesGrid } from "@/components/diagnostico/DimensionesGrid";

const entregables = [
  {
    titulo: "Informe ejecutivo",
    descripcion:
      "Diagnóstico completo con tu nivel de madurez, brechas priorizadas y recomendaciones, listo para presentar.",
  },
  {
    titulo: "Hoja de ruta",
    descripcion:
      "Plan por etapas: qué resolver primero, después y en el mediano plazo.",
  },
  {
    titulo: "Carta Gantt",
    descripcion:
      "Cronograma con acciones, responsables y plazos para ejecutar.",
  },
];

export function Presentacion() {
  return (
    <>
      <main className="flex-1 bg-paper pb-28">
        {/* Identidad */}
        <div className="dg-shell flex items-center justify-between gap-4 py-7">
          <Logo variant="dark" height={46} />
          <div className="flex items-center gap-5">
            <span className="hidden text-sm text-muted lg:block">
              Diagnóstico de Madurez de RR.HH.
            </span>
            {/* Entrada para quien ya es cliente: la cuenta se crea al contratar
                un plan, así que no es un "registrarse", es volver a su Suite. */}
            <Link
              href="/login"
              className="flex flex-none items-center gap-1.5 rounded-xl border border-line px-3.5 py-2 text-sm font-semibold text-navy-800 transition-colors hover:border-emerald-300 hover:text-emerald-700"
            >
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden
              >
                <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
                <path d="M10 17l5-5-5-5M15 12H3" />
              </svg>
              Iniciar sesión
            </Link>
          </div>
        </div>

        {/* Apertura */}
        <section className="dg-shell pt-10 lg:pt-16">
          <div className="grid items-center gap-x-12 gap-y-10 lg:grid-cols-[1fr_0.85fr]">
            <div>
              <h1 className="font-display text-[2.6rem] font-bold leading-[1.02] tracking-tight text-ink sm:text-6xl">
                Diagnóstico de Madurez de RR.HH.
              </h1>
              <p className="mt-7 max-w-xl text-lg leading-relaxed text-copy">
                El objetivo es darte una radiografía completa de cómo está hoy
                la gestión de personas de tu empresa: reconocer tus fortalezas,
                detectar las brechas que te exponen a riesgos, y entregarte un
                plan de acción y una hoja de ruta claros para avanzar.
              </p>

              <div className="mt-9 flex flex-wrap items-center gap-x-8 gap-y-4">
                <div className="flex items-baseline gap-2.5">
                  <span className="font-display text-4xl font-bold tabular-nums text-ink">
                    8
                  </span>
                  <span className="text-base font-medium text-copy">
                    dimensiones
                  </span>
                </div>
                <span aria-hidden className="h-8 w-px bg-line" />
                <div className="flex items-baseline gap-2.5">
                  <span className="font-display text-4xl font-bold tabular-nums text-ink">
                    30
                  </span>
                  <span className="text-base font-medium text-copy">
                    minutos como máximo
                  </span>
                </div>
              </div>
            </div>

            <RadarDiagnostico className="order-first lg:order-none" />
          </div>
        </section>

        {/* Qué evaluamos — banda con fondo propio */}
        <section className="mt-16 border-t border-line bg-paper-2 lg:mt-24">
          <div className="dg-shell py-16 lg:py-20">
            <h2 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              Qué evaluamos
            </h2>

            <DimensionesGrid />
          </div>
        </section>

        {/* Qué recibes — secuencia conectada */}
        <section className="bg-navy-900 text-ondark">
          <div className="dg-shell py-16 lg:py-24">
            <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
              Qué recibes al terminar
            </h2>
            <p className="mt-3 text-base text-ondark-soft">
              Tres entregables que se construyen uno sobre otro.
            </p>

            <div className="relative mt-16">
              {/* Línea conectora luminosa */}
              <div
                aria-hidden
                className="absolute left-[16.6%] right-[16.6%] top-7 hidden h-[3px] rounded-full md:block"
                style={{
                  background:
                    "linear-gradient(90deg, rgba(20,164,122,0.2), rgba(34,185,138,0.9) 50%, rgba(20,164,122,0.2))",
                  boxShadow:
                    "0 0 12px rgba(34,185,138,0.65), 0 0 4px rgba(34,185,138,0.9)",
                }}
              >
                {/* Pulso de luz que recorre la línea */}
                <span
                  className="dg-travel absolute top-1/2 h-4 w-24 rounded-full"
                  style={{
                    transform: "translate(-50%, -50%)",
                    background:
                      "radial-gradient(closest-side, rgba(150,255,215,0.95), rgba(34,185,138,0))",
                    filter: "blur(1px)",
                  }}
                />
              </div>

              <div className="grid gap-10 md:grid-cols-3 md:gap-8">
                {entregables.map((e, i) => (
                  <div
                    key={e.titulo}
                    className="flex flex-col items-center text-center"
                  >
                    {/* Nodo */}
                    <span
                      className="dg-pop relative z-10 flex h-14 w-14 items-center justify-center"
                      style={{ animationDelay: `${i * 0.18}s` }}
                    >
                      {/* Halo latiente */}
                      <span
                        aria-hidden
                        className="dg-node-glow absolute -inset-3 rounded-full"
                        style={{
                          background: `radial-gradient(closest-side, rgba(34,185,138,${0.4 + i * 0.22}), transparent)`,
                          animationDelay: `${i * 0.5}s`,
                        }}
                      />
                      <span
                        className="relative flex h-14 w-14 items-center justify-center rounded-full border bg-navy-800 font-display text-xl font-bold tabular-nums text-emerald-300"
                        style={{
                          borderColor: `rgba(34,185,138,${0.4 + i * 0.28})`,
                          boxShadow: `0 0 18px rgba(34,185,138,${0.25 + i * 0.15}), inset 0 0 12px rgba(34,185,138,${0.1 + i * 0.08})`,
                        }}
                      >
                        {String(i + 1).padStart(2, "0")}
                      </span>
                    </span>

                    {/* Tarjeta */}
                    <div className="mt-8 flex w-full flex-1 flex-col rounded-2xl border border-white/10 bg-white/[0.04] p-8 transition-colors duration-200 hover:border-emerald-400/40">
                      <h3 className="font-display text-2xl font-semibold text-ondark">
                        {e.titulo}
                      </h3>
                      <p className="mt-3 text-base leading-relaxed text-ondark-soft">
                        {e.descripcion}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* CTA fijo — siempre visible */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper/90 backdrop-blur-md">
        <div className="dg-shell flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[17px] font-medium leading-snug text-ink">
            Tu avance se guarda solo. Puedes pausar y retomar cuando quieras.
          </p>
          <Link
            href="/diagnostico/datos"
            className="inline-flex flex-none items-center justify-center gap-2 rounded-xl bg-emerald-600 px-7 py-3.5 text-[15px] font-semibold text-white transition-colors hover:bg-emerald-500"
          >
            Entrar al diagnóstico
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
            >
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </Link>
        </div>
      </div>
    </>
  );
}
