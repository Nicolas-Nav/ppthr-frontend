"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/**
 * Rescata los enlaces de correos enviados ANTES de que el token pasara al
 * fragmento (H-01).
 *
 * El enlace viejo era `/encuesta/<token>`; el nuevo, `/encuesta#<token>`. Al
 * borrar la ruta vieja, cada correo que ya estaba en la bandeja de un cliente
 * pasó a mostrar "esta página no existe". Esto los reenvía a la forma nueva.
 *
 * Sobre la exposición del token: sí, al abrir el enlace viejo la ruta —con el
 * token— llega al servidor una vez y queda en el log de esa petición. No es un
 * agujero nuevo: ese token concreto ya viajaba así cada vez que la persona
 * abría el enlace, desde el día en que se le mandó el correo. Lo que se evita
 * es que **los enlaces nuevos** vuelvan a hacerlo, y aquí se cambia una
 * exposición ya ocurrida por que el cliente no se quede fuera.
 *
 * `replace` y no `push`: así el historial no conserva la URL con el token y el
 * botón de atrás no vuelve a ella.
 */
export function RedirigirAFragmento({
  destino,
  token,
}: {
  destino: string;
  token: string;
}) {
  const router = useRouter();

  useEffect(() => {
    router.replace(`${destino}#${token}`);
  }, [router, destino, token]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-paper px-6">
      <p className="text-sm text-muted">Abriendo tu diagnóstico…</p>
    </main>
  );
}
