// "/api" (relativo) pasa por el rewrite de next.config.ts, que reenvía al
// backend local — esto es lo que permite que un único túnel de ngrok
// (solo del frontend) funcione, evitando además el bloqueo de CORS.
// TODO(borrar en prod): en producción define NEXT_PUBLIC_API_URL con el
// dominio real del backend para que las llamadas vayan directo, sin pasar
// por este rewrite.
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "/api";

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    headers: {
      "Content-Type": "application/json",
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
    throw new Error(`Error ${res.status} al llamar a ${path}`);
  }

  return res.json();
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: "POST", body: body ? JSON.stringify(body) : undefined }),
  patch: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: "PATCH", body: body ? JSON.stringify(body) : undefined }),
};
