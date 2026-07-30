// Manejo de sesión en el cliente. El accessToken (JWT) que devuelve el backend
// vive en localStorage. No es httpOnly, así que la seguridad real la hace el
// backend (verifica la firma en cada request); acá solo lo usamos para la UI y
// los guards de layout.

const CLAVE = "ppthr_token";

export type Rol = "ADMIN" | "EMPRESA";

export interface SesionPayload {
  sub: number;
  rol: Rol;
  clienteSuiteId: number | null;
  nombre: string;
  correo: string;
  exp?: number;
}

export function guardarToken(token: string): void {
  if (typeof window !== "undefined") localStorage.setItem(CLAVE, token);
  emitirCambioSesion();
}

export function leerToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(CLAVE);
}

export function borrarToken(): void {
  if (typeof window !== "undefined") localStorage.removeItem(CLAVE);
  emitirCambioSesion();
}

/** Decodifica el payload del JWT (sin verificar la firma — eso es del backend). */
export function decodificarPayload(token: string | null): SesionPayload | null {
  if (!token) return null;
  try {
    const base64 = token.split(".")[1];
    const binary = atob(base64.replace(/-/g, "+").replace(/_/g, "/"));
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    const json = new TextDecoder().decode(bytes);
    return JSON.parse(json) as SesionPayload;
  } catch {
    return null;
  }
}

/** La sesión activa (payload) o null si no hay token o está vencido. */
export function sesionActiva(): SesionPayload | null {
  const payload = decodificarPayload(leerToken());
  if (!payload) return null;
  if (payload.exp && payload.exp * 1000 < Date.now()) {
    borrarToken();
    return null;
  }
  return payload;
}

// --- Store para useSyncExternalStore (Sidebar, guards de layout) ---
// Se lee la sesión desde este store en vez de un useEffect+setState: el snapshot
// del cliente se cachea por token (referencia estable, si no React entra en
// loop) y el del servidor es null (evita el hydration mismatch).

type ListenerSesion = () => void;
const listenersSesion = new Set<ListenerSesion>();

let tokenCache: string | null = null;
let sesionCache: SesionPayload | null = null;

/** Notifica a los suscriptores que la sesión pudo cambiar (login/logout). */
function emitirCambioSesion(): void {
  for (const l of listenersSesion) l();
}

/** Suscripción para useSyncExternalStore: cambios en esta pestaña y en otras. */
export function suscribirSesion(listener: ListenerSesion): () => void {
  listenersSesion.add(listener);
  if (typeof window !== "undefined") {
    window.addEventListener("storage", listener);
  }
  return () => {
    listenersSesion.delete(listener);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", listener);
    }
  };
}

/** Snapshot del cliente: solo recomputa si cambió el token (pura, sin escribir). */
export function snapshotSesion(): SesionPayload | null {
  const token = leerToken();
  if (token !== tokenCache) {
    tokenCache = token;
    const payload = decodificarPayload(token);
    sesionCache =
      payload && (!payload.exp || payload.exp * 1000 >= Date.now())
        ? payload
        : null;
  }
  return sesionCache;
}

/** Snapshot del servidor: sin localStorage, siempre null. */
export function snapshotSesionServidor(): SesionPayload | null {
  return null;
}
