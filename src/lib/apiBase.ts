// En producción NEXT_PUBLIC_API_URL trae el dominio del backend y las llamadas
// van directo. En local queda "/api" (relativo), que pasa por el rewrite de
// next.config.ts: así el navegador habla con un solo origen.
//
// Vive en su propio archivo para que `auth.ts` y `api.ts` puedan usarlo sin
// importarse entre sí (api necesita el token CSRF de auth, y auth necesita
// llamar a /auth/session).
export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "/api";
