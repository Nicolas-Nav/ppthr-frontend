import { leerToken, borrarToken } from "./auth";

// "/api" (relativo) pasa por el rewrite de next.config.ts, que reenvía al
// backend local — esto es lo que permite que un único túnel de ngrok
// (solo del frontend) funcione, evitando además el bloqueo de CORS.
// TODO(borrar en prod): en producción define NEXT_PUBLIC_API_URL con el
// dominio real del backend para que las llamadas vayan directo, sin pasar
// por este rewrite.
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "/api";

/**
 * Corte por defecto. Sin esto, si el backend no responde —instancia fría de
 * Cloud Run, red mala— la promesa quedaba colgada para siempre: spinner eterno
 * y botones en "Guardando…" que nunca vuelven.
 *
 * 30 s es holgado para cualquier llamada normal. Las que generan informes con
 * Claude tardan más de un minuto y pasan su propio `timeoutMs` (ver
 * TIMEOUT_INFORMES): un corte corto ahí sí rompería la aplicación.
 */
const TIMEOUT_MS = 30_000;

/** Para las llamadas que esperan a que Claude genere un informe. */
export const TIMEOUT_INFORMES = 180_000;

async function request<T>(
  path: string,
  options?: RequestInit,
  timeoutMs: number = TIMEOUT_MS,
): Promise<T> {
  const token = leerToken();
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      signal: AbortSignal.timeout(timeoutMs),
      headers: {
        "Content-Type": "application/json",
        // Sesión (JWT) si hay: el backend la exige en los endpoints protegidos.
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        // TODO(borrar en prod): sin esto, ngrok intercepta CADA llamada fetch
        // con su página de advertencia (interstitial) y devuelve HTML en vez
        // del JSON real — rompía la encuesta al mostrarla a un navegador real
        // (confirmado: curl sin User-Agent de navegador no la mostraba, pero
        // con uno sí, con header "Ngrok-Error-Code: ERR_NGROK_6024"). Este
        // header le dice a ngrok que la salte. Solo aplica mientras se use
        // ngrok para demos; no afecta nada en producción sin túnel.
        "ngrok-skip-browser-warning": "true",
      },
      ...options,
    });
  } catch (e) {
    // AbortSignal.timeout aborta con TimeoutError; el resto son caídas de red.
    // Se traduce a un Error normal para que los `catch` de la UI muestren algo
    // entendible en vez de "signal is aborted without reason".
    if (e instanceof DOMException && e.name === "TimeoutError") {
      throw new Error(
        "El servidor está tardando demasiado en responder. Inténtalo de nuevo.",
      );
    }
    throw new Error("No pudimos conectar con el servidor. Revisa tu conexión.");
  }

  if (!res.ok) {
    // El backend (NestJS ValidationPipe) devuelve { message: string | string[] }.
    // Lo propagamos para poder mostrar el motivo real en la UI, en vez de un
    // error genérico.
    let detalle = "";
    try {
      const cuerpo = (await res.json()) as {
        message?: string | string[] | { message?: string | string[] };
      };
      const raw = cuerpo?.message;
      let m: string | string[] | undefined;
      if (raw && typeof raw === "object" && !Array.isArray(raw)) {
        m = raw.message; // BadRequestException anidada { message: [...] }
      } else if (typeof raw === "string" || Array.isArray(raw)) {
        m = raw;
      }
      detalle = Array.isArray(m) ? m.join(" · ") : (m ?? "");
    } catch {
      // respuesta sin cuerpo JSON: nos quedamos con el status
    }
    // 401: sesión vencida o inválida → limpiamos y mandamos a login (salvo que
    // ya estemos ahí, para no romper el mensaje "credenciales inválidas").
    if (res.status === 401) {
      borrarToken();
      if (
        typeof window !== "undefined" &&
        !window.location.pathname.startsWith("/login")
      ) {
        // Recarga completa a propósito (no router.push): la sesión murió, y
        // así se descarta todo el estado del cliente que quedó colgado de ella.
        window.location.href = "/login";
      }
    }
    throw new Error(detalle || `Error ${res.status} al llamar a ${path}`);
  }

  // Una respuesta OK pero sin cuerpo (204, o un 200 vacío) hacía que
  // `res.json()` lanzara un SyntaxError que llegaba crudo a la UI: la
  // operación había funcionado y el usuario veía un error igual.
  const texto = await res.text();
  if (!texto) return undefined as T;
  try {
    return JSON.parse(texto) as T;
  } catch {
    throw new Error("El servidor devolvió una respuesta inesperada.");
  }
}

export const api = {
  get: <T>(path: string, timeoutMs?: number) =>
    request<T>(path, undefined, timeoutMs),
  post: <T>(path: string, body?: unknown, timeoutMs?: number) =>
    request<T>(
      path,
      { method: "POST", body: body ? JSON.stringify(body) : undefined },
      timeoutMs,
    ),
  patch: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: "PATCH", body: body ? JSON.stringify(body) : undefined }),
  put: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: "PUT", body: body ? JSON.stringify(body) : undefined }),
  del: <T>(path: string) => request<T>(path, { method: "DELETE" }),
};
