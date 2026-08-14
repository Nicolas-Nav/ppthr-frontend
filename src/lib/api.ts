import { API_URL } from "./apiBase";
import {
  cargarSesion,
  limpiarSesion,
  refrescarSesion,
  tokenCsrf,
} from "./auth";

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

/** Las que no cambian estado no llevan token CSRF (el backend tampoco lo pide). */
const SEGUROS = new Set(["GET", "HEAD", "OPTIONS"]);

function metodoDe(options?: RequestInit): string {
  return options?.method ?? "GET";
}

async function enviar(
  path: string,
  options: RequestInit | undefined,
  timeoutMs: number,
): Promise<Response> {
  const metodo = metodoDe(options);
  const csrf = tokenCsrf();
  return fetch(`${API_URL}${path}`, {
    signal: AbortSignal.timeout(timeoutMs),
    // La sesión va en cookie HttpOnly (F-02b): sin esto el navegador no la
    // manda, porque en producción el backend está en otro dominio.
    credentials: "include",
    ...options,
    // Va DESPUÉS del spread y fusionando: si `options` trajera su propio
    // `headers` y se dejara que el spread ganara, se perderían el
    // Content-Type y el token CSRF, y toda escritura empezaría a dar 403.
    headers: {
      "Content-Type": "application/json",
      // Contra CSRF: el backend compara esta cabecera con su cookie. Una
      // página de otro sitio no puede ponerla porque no puede leer el valor.
      ...(csrf && !SEGUROS.has(metodo) ? { "X-CSRF-Token": csrf } : {}),
      ...(options?.headers as Record<string, string> | undefined),
    },
  });
}

async function request<T>(
  path: string,
  options?: RequestInit,
  timeoutMs: number = TIMEOUT_MS,
): Promise<T> {
  let res: Response;
  try {
    res = await enviar(path, options, timeoutMs);

    // El access token dura 15 minutos. Cuando vence, se renueva con el refresh
    // (cookie) y se reintenta UNA vez, de forma transparente: si no, el usuario
    // vería un cierre de sesión cada cuarto de hora.
    //
    // No se reintenta el propio login ni el refresh: ahí un 401 significa
    // "credenciales incorrectas" o "refresh agotado", y reintentar solo
    // escondería el error real.
    const esRutaDeSesion = path.startsWith("/auth/");
    if (res.status === 401 && !esRutaDeSesion) {
      if (await refrescarSesion()) {
        res = await enviar(path, options, timeoutMs);
      }
    }

    // 403 por CSRF desincronizado. Pasa con varias pestañas abiertas: si en una
    // se renueva la sesión, la cookie de CSRF cambia y la otra se queda con el
    // valor viejo en memoria. Se vuelve a pedir el actual y se reintenta una
    // vez; sin esto el usuario vería fallar un guardado sin motivo aparente.
    if (
      res.status === 403 &&
      !esRutaDeSesion &&
      !SEGUROS.has(metodoDe(options))
    ) {
      await cargarSesion();
      if (tokenCsrf()) res = await enviar(path, options, timeoutMs);
    }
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
    // 401 que sobrevivió al intento de renovación: la sesión murió de verdad.
    // Se limpia y se manda a login (salvo que ya estemos ahí, para no romper el
    // mensaje "credenciales inválidas").
    if (res.status === 401) {
      limpiarSesion();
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

/**
 * Cabecera por la que viajan los tokens de un solo uso (H-01).
 *
 * No van en la URL: Cloud Run escribe la URL completa de cada petición en sus
 * logs, y ahí quedaba un token de reset válido —suficiente para tomar la
 * cuenta— a la vista de cualquiera con acceso a los logs del proyecto. Las
 * cabeceras no se registran.
 */
export const CABECERA_TOKEN = "X-Ppthr-Token";

export const api = {
  get: <T>(path: string, timeoutMs?: number) =>
    request<T>(path, undefined, timeoutMs),
  /** GET con un token de un solo uso en la cabecera (reset, activación). */
  getConToken: <T>(path: string, token: string, timeoutMs?: number) =>
    request<T>(path, { headers: { [CABECERA_TOKEN]: token } }, timeoutMs),
  /** POST autorizado por token de diagnóstico (encuesta pública). */
  postConToken: <T>(
    path: string,
    token: string,
    body?: unknown,
    timeoutMs?: number,
  ) =>
    request<T>(
      path,
      {
        method: "POST",
        headers: { [CABECERA_TOKEN]: token },
        body: body ? JSON.stringify(body) : undefined,
      },
      timeoutMs,
    ),
  post: <T>(path: string, body?: unknown, timeoutMs?: number) =>
    request<T>(
      path,
      { method: "POST", body: body ? JSON.stringify(body) : undefined },
      timeoutMs,
    ),
  patch: <T>(path: string, body?: unknown) =>
    request<T>(path, {
      method: "PATCH",
      body: body ? JSON.stringify(body) : undefined,
    }),
  put: <T>(path: string, body?: unknown) =>
    request<T>(path, {
      method: "PUT",
      body: body ? JSON.stringify(body) : undefined,
    }),
  del: <T>(path: string) => request<T>(path, { method: "DELETE" }),
};
