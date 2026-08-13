"use client";

import "./globals.css";

/**
 * Último recurso: solo entra si el error ocurre en el layout raíz, donde ni
 * siquiera existe ya el árbol de la app. Reemplaza al layout raíz completo,
 * así que tiene que traer sus propias etiquetas <html> y <body> y su CSS.
 *
 * Por eso va sin las fuentes ni el ToastProvider: si el layout raíz es lo que
 * falló, depender de él sería volver a fallar. Deliberadamente mínimo.
 */
export default function GlobalError({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  return (
    <html lang="es">
      <body className="min-h-full">
        <title>Algo salió mal · PPT HR</title>
        <main className="flex min-h-screen flex-col items-center justify-center px-6 py-16 text-center">
          <p className="text-sm font-semibold tracking-wide text-emerald-600 uppercase">
            PPT HR
          </p>
          <h1 className="mt-3 text-2xl font-semibold text-ink sm:text-3xl">
            Algo salió mal
          </h1>
          <p className="mt-3 max-w-md text-[15px] leading-relaxed text-copy">
            La aplicación no pudo cargarse. Inténtalo de nuevo en unos
            segundos.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => unstable_retry()}
              className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700"
            >
              Reintentar
            </button>
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages --
                global-error reemplaza al layout raíz: el árbol de la app (y con
                él el router de next/link) es justamente lo que falló. Un <a>
                fuerza una recarga completa, que es lo único que garantiza
                volver a un estado sano. */}
            <a
              href="/"
              className="rounded-xl border border-line px-5 py-2.5 text-sm font-semibold text-copy transition hover:bg-paper-2"
            >
              Ir al inicio
            </a>
          </div>
          {error.digest && (
            <p className="mt-8 text-xs text-muted">
              Código de referencia:{" "}
              <span className="font-mono">{error.digest}</span>
            </p>
          )}
        </main>
      </body>
    </html>
  );
}
