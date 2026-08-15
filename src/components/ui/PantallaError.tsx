"use client";

import { useEffect } from "react";
import Link from "next/link";

/**
 * Pantalla que se muestra cuando un error rompe el render.
 *
 * Antes no existía ningún error boundary en la app: cualquier excepción
 * durante el render tumbaba el árbol completo y Next mostraba su pantalla
 * cruda de "Application error: a client-side exception has occurred", sin
 * marca y sin forma de volver. Esto la reemplaza y, sobre todo, deja una
 * salida: reintentar o irse al inicio.
 *
 * `reintentar` vuelve a montar el segmento que falló, así que sirve de verdad
 * cuando la causa fue temporal (una respuesta a medias, la red del cliente).
 */
export function PantallaError({
  error,
  reintentar,
  titulo = "Algo salió mal",
  descripcion = "No pudimos mostrar esta página. Puede ser algo puntual: inténtalo de nuevo.",
}: {
  error: Error & { digest?: string };
  reintentar?: () => void;
  titulo?: string;
  descripcion?: string;
}) {
  useEffect(() => {
    // Queda en la consola del navegador para poder diagnosticarlo con el
    // usuario al teléfono. En producción Next no expone el mensaje real de
    // los errores de servidor: para esos, lo que sirve es el `digest`, que
    // permite calzarlo con el log del backend.
    console.error("[PPT HR] error de render:", error);
  }, [error]);

  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
      <p className="text-sm font-semibold tracking-wide text-emerald-600 uppercase">
        PPT HR
      </p>
      <h1 className="mt-3 text-2xl font-semibold text-ink sm:text-3xl">
        {titulo}
      </h1>
      <p className="mt-3 max-w-md text-[15px] leading-relaxed text-copy">
        {descripcion}
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        {reintentar && (
          <button
            type="button"
            onClick={reintentar}
            className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700"
          >
            Reintentar
          </button>
        )}
        <Link
          href="/"
          className="rounded-xl border border-line px-5 py-2.5 text-sm font-semibold text-copy transition hover:bg-paper-2"
        >
          Ir al inicio
        </Link>
      </div>

      {error.digest && (
        <p className="mt-8 text-xs text-muted">
          Código de referencia:{" "}
          <span className="font-mono">{error.digest}</span>
        </p>
      )}
    </main>
  );
}
