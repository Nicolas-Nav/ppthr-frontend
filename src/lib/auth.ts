// Manejo de sesión en el cliente.
//
// Antes el JWT vivía en localStorage y de ahí se sacaba el rol, el nombre y el
// clienteSuiteId decodificando el propio token. Eso significaba que cualquier
// script que llegara a ejecutarse en la página podía leerse la sesión entera y
// llevársela (hallazgo F-02).
//
// Ahora el token va en una cookie HttpOnly que este código NO puede leer —esa
// es justamente la idea— así que la identidad se le pregunta al servidor con
// GET /auth/session y se cachea en memoria. Al recargar la página se vuelve a
// preguntar; la cookie viaja sola.

import { API_URL } from "./apiBase";

export type Rol = "ADMIN" | "EMPRESA";

export interface SesionPayload {
  id: number;
  rol: Rol;
  clienteSuiteId: number | null;
  nombre: string;
  correo: string;
}

interface RespuestaSesion {
  usuario: SesionPayload;
  csrfToken: string | null;
}

// `undefined` = todavía no se sabe (no se ha preguntado o está en curso).
// `null` = se preguntó y no hay sesión. La diferencia importa: sin ella, el
// guard de layout mandaría a /login durante el primer render de cada recarga.
let sesionCache: SesionPayload | null | undefined = undefined;
let csrf: string | null = null;
let cargaEnCurso: Promise<SesionPayload | null> | null = null;

/**
 * Token CSRF de la sesión. El backend lo devuelve en el cuerpo de /auth/login
 * y /auth/session, no en una cookie legible: cuando el backend está en otro
 * dominio (producción), el navegador no deja leer sus cookies desde acá.
 */
export function tokenCsrf(): string | null {
  return csrf;
}

/** Guarda la sesión recién abierta (login o refresh). */
export function guardarSesion(
  usuario: SesionPayload,
  csrfToken: string | null,
): void {
  sesionCache = usuario;
  csrf = csrfToken;
  emitirCambioSesion();
}

/** Olvida la sesión en memoria. Las cookies las borra el backend. */
export function limpiarSesion(): void {
  sesionCache = null;
  csrf = null;
  emitirCambioSesion();
}

/**
 * Pregunta al servidor quién es el usuario actual. Se llama al montar el guard
 * de layout, una vez por carga de página.
 *
 * Las llamadas concurrentes comparten la misma promesa: si no, cada componente
 * que se monta a la vez dispararía su propio GET /auth/session.
 */
export function cargarSesion(): Promise<SesionPayload | null> {
  if (cargaEnCurso) return cargaEnCurso;

  const pedirSesion = () =>
    fetch(`${API_URL}/auth/session`, {
      credentials: "include",
      signal: AbortSignal.timeout(15_000),
    });

  cargaEnCurso = pedirSesion()
    .then(async (res) => {
      // El access token dura 15 minutos, el refresh 7 días. Al volver a la
      // pestaña al día siguiente el primero está vencido y esta llamada da 401;
      // sin este reintento el usuario tendría que volver a entrar cada vez,
      // teniendo una sesión perfectamente válida.
      if (res.status === 401 && (await refrescarSesion())) {
        res = await pedirSesion();
      }
      if (!res.ok) {
        limpiarSesion();
        return null;
      }
      const datos = (await res.json()) as RespuestaSesion;
      guardarSesion(datos.usuario, datos.csrfToken);
      return datos.usuario;
    })
    .catch(() => {
      // Sin red no se puede afirmar que no haya sesión, pero tampoco se puede
      // dejar la app colgada: se trata como "sin sesión" y el usuario reintenta.
      limpiarSesion();
      return null;
    })
    .finally(() => {
      cargaEnCurso = null;
    });

  return cargaEnCurso;
}

/** Renueva el access token con el refresh de la cookie. Lo usa api.ts ante un 401. */
export async function refrescarSesion(): Promise<boolean> {
  try {
    const res = await fetch(`${API_URL}/auth/refresh`, {
      method: "POST",
      credentials: "include",
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) return false;
    const datos = (await res.json()) as RespuestaSesion;
    guardarSesion(datos.usuario, datos.csrfToken);
    return true;
  } catch {
    return false;
  }
}

/** Cierra la sesión en el servidor (revoca el refresh) y limpia la memoria. */
export async function cerrarSesion(): Promise<void> {
  try {
    await fetch(`${API_URL}/auth/logout`, {
      method: "POST",
      credentials: "include",
      headers: csrf ? { "X-CSRF-Token": csrf } : {},
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    // Si el logout no llega, igual se olvida la sesión de este lado; el refresh
    // caduca solo.
  }
  limpiarSesion();
}

/** La sesión ya conocida, o null. No dispara peticiones. */
export function sesionActiva(): SesionPayload | null {
  return sesionCache ?? null;
}

/** `true` mientras no se sepa si hay sesión (primer render de cada recarga). */
export function sesionDesconocida(): boolean {
  return sesionCache === undefined;
}

// --- Store para useSyncExternalStore (Sidebar, guards de layout) ---

type ListenerSesion = () => void;
const listenersSesion = new Set<ListenerSesion>();

function emitirCambioSesion(): void {
  for (const l of listenersSesion) l();
}

export function suscribirSesion(listener: ListenerSesion): () => void {
  listenersSesion.add(listener);
  return () => {
    listenersSesion.delete(listener);
  };
}

/**
 * Snapshot del cliente. Devuelve la MISMA referencia mientras la sesión no
 * cambie: si se devolviera un objeto nuevo cada vez, React entraría en bucle.
 */
export function snapshotSesion(): SesionPayload | null {
  return sesionCache ?? null;
}

/** Snapshot del servidor: en SSR nunca hay sesión conocida. */
export function snapshotSesionServidor(): SesionPayload | null {
  return null;
}
