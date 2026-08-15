"use client";

import type { ReactNode } from "react";

interface Props {
  abierto: boolean;
  titulo: string;
  mensaje: ReactNode;
  confirmarLabel?: string;
  cancelarLabel?: string;
  tono?: "emerald" | "rose";
  procesando?: boolean;
  onConfirmar: () => void;
  onCancelar: () => void;
}

// Modal de confirmación de marca (reemplaza el window.confirm del navegador).
export function ConfirmDialog({
  abierto,
  titulo,
  mensaje,
  confirmarLabel = "Confirmar",
  cancelarLabel = "Cancelar",
  tono = "emerald",
  procesando = false,
  onConfirmar,
  onCancelar,
}: Props) {
  if (!abierto) return null;

  const acento =
    tono === "rose"
      ? {
          btn: "bg-rose-600 hover:bg-rose-700",
          chip: "bg-rose-50 text-rose-600",
        }
      : {
          btn: "bg-emerald-600 hover:bg-emerald-700",
          chip: "bg-emerald-50 text-emerald-600",
        };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-ink/40 backdrop-blur-sm"
        onClick={procesando ? undefined : onCancelar}
      />
      <div
        role="dialog"
        aria-modal="true"
        className="dg-fade-up relative w-full max-w-md rounded-2xl border border-line bg-white p-6 shadow-2xl"
      >
        <div
          className={`flex h-11 w-11 items-center justify-center rounded-full ${acento.chip}`}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.8}
            className="h-5 w-5"
            aria-hidden="true"
          >
            {tono === "rose" ? (
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z"
              />
            ) : (
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
              />
            )}
          </svg>
        </div>

        <h2 className="mt-4 font-display text-lg font-bold text-ink">
          {titulo}
        </h2>
        <div className="mt-2 text-[13.5px] leading-relaxed text-copy">
          {mensaje}
        </div>

        <div className="mt-6 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancelar}
            disabled={procesando}
            className="rounded-xl border border-line px-4 py-2 text-[13px] font-semibold text-ink transition-colors hover:bg-paper-2 disabled:opacity-50"
          >
            {cancelarLabel}
          </button>
          <button
            type="button"
            onClick={onConfirmar}
            disabled={procesando}
            className={`rounded-xl px-4 py-2 text-[13px] font-semibold text-white transition-colors disabled:opacity-50 ${acento.btn}`}
          >
            {procesando ? "Procesando…" : confirmarLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
