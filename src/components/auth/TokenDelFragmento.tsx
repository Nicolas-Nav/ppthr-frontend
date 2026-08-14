"use client";

import { useEffect, useState } from "react";

/**
 * Lee el token de un solo uso del fragmento de la URL (H-01).
 *
 * Los enlaces de los correos pasaron de `…/restablecer/<token>` a
 * `…/restablecer#<token>`. La diferencia importa: **el navegador nunca manda al
 * servidor lo que va tras `#`**. Antes el token quedaba en la URL de la
 * petición, y Cloud Run registra esa URL completa en sus logs por cada visita;
 * cualquiera con acceso a los logs del proyecto leía un token válido y podía
 * restablecer la contraseña de esa persona. Tampoco viaja ya en el `Referer` si
 * la página enlaza a un tercero.
 *
 * Estados: `undefined` mientras se lee (solo existe en el cliente) y `null` si
 * el enlace viene sin token — que es lo que pasa con los correos antiguos, ya
 * enviados, cuyo enlace lleva el token en el path.
 */
export function useTokenDelFragmento(): string | null | undefined {
  const [token, setToken] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    const leer = () => {
      const bruto = window.location.hash.slice(1).trim();
      setToken(bruto === "" ? null : decodeURIComponent(bruto));
    };
    leer();
    // Si alguien pega otro enlace sin recargar, se vuelve a leer.
    window.addEventListener("hashchange", leer);
    return () => window.removeEventListener("hashchange", leer);
  }, []);

  return token;
}

/** Mensaje común cuando el enlace llega sin token. */
export function EnlaceIncompleto({ que }: { que: string }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-paper px-6">
      <div className="w-full max-w-md text-center">
        <h1 className="font-display text-2xl font-bold text-ink">
          Enlace incompleto
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-muted">
          Este enlace no trae el código necesario para {que}. Suele pasar cuando
          el correo se reenvía o se copia a medias.
        </p>
        <p className="mt-3 text-[15px] leading-relaxed text-muted">
          Ábrelo directamente desde el correo que te enviamos, o pide uno nuevo.
        </p>
      </div>
    </main>
  );
}
