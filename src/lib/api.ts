import { leerToken, borrarToken } from "./auth";

// "/api" (relativo) pasa por el rewrite de next.config.ts, que reenvía al
// backend local — esto es lo que permite que un único túnel de ngrok
// (solo del frontend) funcione, evitando además el bloqueo de CORS.
// TODO(borrar en prod): en producción define NEXT_PUBLIC_API_URL con el
// dominio real del backend para que las llamadas vayan directo, sin pasar
// por este rewrite.
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "/api";

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const token = leerToken();
  const res = await fetch(`${API_URL}${path}`, {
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
        window.location.href = "/login";
      }
    }
    throw new Error(detalle || `Error ${res.status} al llamar a ${path}`);
  }

  return res.json();
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: "POST", body: body ? JSON.stringify(body) : undefined }),
  patch: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: "PATCH", body: body ? JSON.stringify(body) : undefined }),
  put: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: "PUT", body: body ? JSON.stringify(body) : undefined }),
  del: <T>(path: string) => request<T>(path, { method: "DELETE" }),
};
