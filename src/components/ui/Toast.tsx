"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

type Tipo = "exito" | "error" | "info";

interface Toast {
  id: number;
  tipo: Tipo;
  mensaje: string;
}

interface ToastApi {
  exito: (mensaje: string) => void;
  error: (mensaje: string) => void;
  info: (mensaje: string) => void;
}

const ToastCtx = createContext<ToastApi | null>(null);

const ESTILO: Record<Tipo, { barra: string; chip: string }> = {
  exito: {
    barra: "border-l-emerald-500",
    chip: "bg-emerald-50 text-emerald-600",
  },
  error: { barra: "border-l-rose-500", chip: "bg-rose-50 text-rose-600" },
  info: { barra: "border-l-navy-800", chip: "bg-paper-2 text-navy-800" },
};

function Icono({ tipo }: { tipo: Tipo }) {
  const d =
    tipo === "exito"
      ? "M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
      : tipo === "error"
        ? "M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z"
        : "M11.25 11.25l.041-.02a.75.75 0 0 1 1.063.852l-.708 2.836a.75.75 0 0 0 1.063.853l.041-.021M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9-3.75h.008v.008H12V8.25Z";
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      className="h-5 w-5"
      aria-hidden="true"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d={d} />
    </svg>
  );
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const cerrar = useCallback(
    (id: number) => setToasts((t) => t.filter((x) => x.id !== id)),
    [],
  );

  const mostrar = useCallback(
    (mensaje: string, tipo: Tipo) => {
      const id = Date.now() + Math.random();
      setToasts((t) => [...t, { id, tipo, mensaje }]);
      setTimeout(() => cerrar(id), 4800);
    },
    [cerrar],
  );

  const api = useMemo<ToastApi>(
    () => ({
      exito: (m) => mostrar(m, "exito"),
      error: (m) => mostrar(m, "error"),
      info: (m) => mostrar(m, "info"),
    }),
    [mostrar],
  );

  return (
    <ToastCtx.Provider value={api}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 top-4 z-[70] flex flex-col items-center gap-2 px-4 sm:inset-x-auto sm:right-4 sm:items-end">
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            className={`dg-fade-up pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border border-line border-l-4 bg-white px-4 py-3 shadow-lg ${ESTILO[t.tipo].barra}`}
          >
            <span
              className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${ESTILO[t.tipo].chip}`}
            >
              <Icono tipo={t.tipo} />
            </span>
            <p className="flex-1 text-[13px] leading-snug text-ink">
              {t.mensaje}
            </p>
            <button
              type="button"
              onClick={() => cerrar(t.id)}
              aria-label="Cerrar"
              className="shrink-0 text-muted transition-colors hover:text-ink"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.8}
                className="h-4 w-4"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M6 18 18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

export function useToast(): ToastApi {
  const ctx = useContext(ToastCtx);
  if (!ctx) throw new Error("useToast debe usarse dentro de <ToastProvider>");
  return ctx;
}
