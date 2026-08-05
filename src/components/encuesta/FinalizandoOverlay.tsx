"use client";

import { useEffect, useState } from "react";

const ETAPAS = [
  "Revisando tus respuestas…",
  "Calculando tu resultado…",
  "Guardando tu diagnóstico…",
  "Preparando tu informe…",
];

// El POST a /finalizar responde rápido a propósito (el Informe Ejecutivo y
// el correo se generan después, en segundo plano — ver EncuestasService).
// No hay eventos reales de progreso que consultar, así que estas etapas son
// un ritmo visual del lado del cliente: avanzan solas hasta un tope de 90%
// mientras la llamada real está en curso (si tarda más que las 4 etapas, se
// queda mostrando la última a 90%, nunca vacío) y saltan a 100% apenas
// `listo` se vuelve true.
export function FinalizandoOverlay({ listo }: { listo: boolean }) {
  const [etapaIdx, setEtapaIdx] = useState(0);

  useEffect(() => {
    if (listo || etapaIdx >= ETAPAS.length - 1) return;
    const t = setTimeout(() => setEtapaIdx((i) => i + 1), 900);
    return () => clearTimeout(t);
  }, [etapaIdx, listo]);

  const progreso = listo
    ? 100
    : Math.round(((etapaIdx + 1) / ETAPAS.length) * 90);
  const mensaje = listo ? "¡Listo!" : ETAPAS[etapaIdx];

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
              <path
                strokeLinecap="round"
                d="M12 3a9 9 0 1 0 9 9"
              />
            </svg>
          )}
        </div>

        <div className="relative mt-5 h-2 overflow-hidden rounded-full bg-paper-2">
          <div
            className="h-full rounded-full bg-gradient-to-r from-emerald-600 via-emerald-500 to-emerald-300 transition-[width] duration-500"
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
        <p className="mt-1 text-[13px] text-muted">No cierres esta pantalla…</p>
      </div>
    </div>
  );
}
