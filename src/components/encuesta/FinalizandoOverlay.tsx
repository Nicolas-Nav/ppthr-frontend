"use client";

import { useEffect, useState } from "react";

// Etapas con el segundo en que aparecen. La espera real la manda la
// generación del Informe Ejecutivo con Claude (~1 minuto), así que las etapas
// están repartidas a lo largo de todo ese rato: antes se quedaba congelado en
// "Preparando tu informe…" al 90% durante un minuto entero y parecía colgado
// (Patricio, ago-2026: "es lenta la cosa, llevó más de 1 min esperando").
const ETAPAS: { desdeSeg: number; texto: string }[] = [
  { desdeSeg: 0, texto: "Revisando tus respuestas…" },
  { desdeSeg: 3, texto: "Calculando tu nivel de madurez…" },
  { desdeSeg: 8, texto: "Guardando tu diagnóstico…" },
  { desdeSeg: 14, texto: "Preparando tu Informe Ejecutivo…" },
  { desdeSeg: 30, texto: "Redactando el análisis de tu empresa…" },
  { desdeSeg: 50, texto: "Afinando los últimos detalles…" },
  { desdeSeg: 75, texto: "Ya casi, gracias por la paciencia…" },
];

// A los 90s la barra llega al 90% y ahí se queda hasta que `listo` la manda a
// 100%: nunca se llena sola, para no prometer un final que no controlamos.
const SEGUNDOS_AL_90 = 90;

export function FinalizandoOverlay({ listo }: { listo: boolean }) {
  const [seg, setSeg] = useState(0);

  useEffect(() => {
    if (listo) return;
    const t = setInterval(() => setSeg((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [listo]);

  const etapa =
    [...ETAPAS].reverse().find((e) => seg >= e.desdeSeg) ?? ETAPAS[0];
  const progreso = listo
    ? 100
    : Math.min(90, Math.round((seg / SEGUNDOS_AL_90) * 90));
  const mensaje = listo ? "¡Listo!" : etapa.texto;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-ink/40 backdrop-blur-sm" />
      <div
        role="status"
        aria-live="polite"
        className="dg-fade-up relative w-full max-w-sm rounded-2xl border border-line bg-white p-6 text-center shadow-2xl"
      >
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
          {listo ? (
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              className="h-5 w-5"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
              />
            </svg>
          ) : (
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              className="h-5 w-5 animate-spin"
              aria-hidden="true"
            >
              <path strokeLinecap="round" d="M12 3a9 9 0 1 0 9 9" />
            </svg>
          )}
        </div>

        <div className="relative mt-5 h-2 overflow-hidden rounded-full bg-paper-2">
          <div
            className="h-full rounded-full bg-gradient-to-r from-emerald-600 via-emerald-500 to-emerald-300 transition-[width] duration-1000"
            style={{ width: `${progreso}%` }}
          />
          {!listo && (
            <span
              aria-hidden
              className="dg-shimmer pointer-events-none absolute inset-y-0 left-0 w-1/4 bg-gradient-to-r from-transparent via-white/45 to-transparent"
            />
          )}
        </div>

        <p className="mt-4 font-display text-[15px] font-semibold text-ink">
          {mensaje}
        </p>
        <p className="mt-1 text-[13px] leading-relaxed text-muted">
          {listo
            ? "Te llevamos a tus resultados…"
            : "Estamos procesando tu información y armando tu informe. Puede tardar hasta un minuto: no cierres esta pantalla."}
        </p>
      </div>
    </div>
  );
}
