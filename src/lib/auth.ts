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
}

export function leerToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(CLAVE);
}

export function borrarToken(): void {
  if (typeof window !== "undefined") localStorage.removeItem(CLAVE);
}

/** Decodifica el payload del JWT (sin verificar la firma — eso es del backend). */
export function decodificarPayload(token: string | null): SesionPayload | null {
  if (!token) return null;
  try {
    const base64 = token.split(".")[1];
    const json = atob(base64.replace(/-/g, "+").replace(/_/g, "/"));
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
