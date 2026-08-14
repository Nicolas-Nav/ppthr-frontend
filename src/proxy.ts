import { NextResponse, type NextRequest } from "next/server";

/**
 * Content-Security-Policy con nonce por petición (H-07).
 *
 * La CSP anterior llevaba `'unsafe-inline'` en `script-src`, lo que anula
 * justo aquello para lo que sirve una CSP: si un script inyectado puede
 * ejecutarse igual, la política no contiene nada. Era una concesión declarada
 * como temporal, atada a la migración de la sesión a cookies — que ya está
 * hecha.
 *
 * Qué cambia respecto de antes: el token ya no es legible desde JavaScript
 * (cookie `HttpOnly`), así que un XSS ya no puede *robar* la sesión. Pero sí
 * puede **actuar** con ella —leer `ppthr_csrf`, que no es HttpOnly por diseño,
 * y emitir peticiones autenticadas—. Esto cierra esa puerta.
 *
 * ── Dos detalles de Next 16 que no son evidentes ──────────────────────────
 *
 * 1. El archivo se llama `proxy.ts`. `middleware` está **deprecado y
 *    renombrado** en esta versión; con el nombre viejo esto no se aplicaría.
 *
 * 2. Next saca el nonce de la cabecera `Content-Security-Policy` de la
 *    **petición**, no de `x-nonce`. Por eso se pone en `requestHeaders` con el
 *    nombre "obligatorio" aunque hacia el navegador salga como Report-Only:
 *    sin eso, Next no le pondría el nonce a sus propios <script> y la política
 *    los bloquearía a todos. `x-nonce` se mantiene solo para que un Server
 *    Component pueda leerlo si algún día hace falta.
 *
 * ── Por qué sale en Report-Only ───────────────────────────────────────────
 *
 * Una CSP estricta mal calibrada rompe la aplicación en producción de una
 * forma que no se ve en desarrollo. Además, el nonce **obliga a renderizado
 * dinámico**: una página estática se genera en el build, cuando no existe la
 * petición, así que no puede llevar nonce — y con `strict-dynamic` sus scripts
 * quedarían bloqueados. Report-Only permite ver exactamente qué se rompería,
 * en producción y sin romper nada, antes de decidir.
 *
 * Para activarla de verdad: `CSP_OBLIGATORIA=true` en el entorno del frontend.
 * Mientras tanto la cabecera de `next.config.ts` sigue aplicando la política
 * permisiva, así que no queda ninguna ventana sin protección.
 */

const API = process.env.NEXT_PUBLIC_API_URL ?? "";
const OBLIGATORIA = process.env.CSP_OBLIGATORIA === "true";

export function proxy(request: NextRequest) {
  const nonce = crypto.randomUUID().replace(/-/g, "");
  const enDesarrollo = process.env.NODE_ENV === "development";

  const csp = [
    "default-src 'self'",
    // 'unsafe-eval' solo en desarrollo: React lo usa para reconstruir las
    // trazas de error del servidor en el navegador. En producción no hace
    // falta ni se incluye.
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${
      enDesarrollo ? " 'unsafe-eval'" : ""
    }`,
    // Permanente, no es una concesión retirable: Tailwind v4 y next/font
    // inyectan estilos inline y no admiten nonce.
    "style-src 'self' 'unsafe-inline'",
    // data: para los PNG embebidos; blob: para las descargas que arma el
    // navegador (el createObjectURL de descargarArchivo).
    "img-src 'self' data: blob:",
    // next/font auto-hospeda las fuentes en el build: no hace falta abrir
    // fonts.gstatic.com.
    "font-src 'self' data:",
    `connect-src 'self'${API ? ` ${API}` : ""}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "upgrade-insecure-requests",
  ].join("; ");

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  // Nombre "obligatorio" a propósito: es de donde Next lee el nonce. Esta
  // cabecera no llega al navegador, va hacia el renderizador.
  requestHeaders.set("Content-Security-Policy", csp);

  const res = NextResponse.next({ request: { headers: requestHeaders } });
  res.headers.set(
    OBLIGATORIA
      ? "Content-Security-Policy"
      : "Content-Security-Policy-Report-Only",
    csp,
  );
  return res;
}

export const config = {
  matcher: [
    {
      // Se excluyen los estáticos (no ejecutan scripts) y las precargas de
      // next/link, que no pintan nada y solo gastarían render dinámico.
      source: "/((?!_next/static|_next/image|favicon.ico).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
