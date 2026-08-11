import { leerToken } from "./auth";

// Misma base que lib/api.ts (pasa por el rewrite de Next en dev).
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "/api";

// Descarga un archivo binario del backend (los informes se sirven por POST).
// A diferencia de `api` (que parsea JSON), esto maneja la respuesta como blob
// y dispara la descarga en el navegador. Lanza si la respuesta no es OK para
// que el llamador lo maneje (p. ej. con un toast).
export async function descargarArchivo(
  path: string,
  fallbackNombre: string,
  method: "POST" | "GET" = "POST",
): Promise<void> {
  const token = leerToken();
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      // Corte generoso a propósito: la primera descarga del Informe Ejecutivo
      // puede generarlo en el momento si la generación automática falló, y eso
      // se va cerca del minuto. Sin ningún corte, en cambio, una descarga que
      // no responde deja el botón en "Descargando…" para siempre.
      signal: AbortSignal.timeout(180_000),
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        "ngrok-skip-browser-warning": "true",
      },
    });
  } catch (e) {
    if (e instanceof DOMException && e.name === "TimeoutError") {
      throw new Error(
        "La descarga está tardando demasiado. Inténtalo de nuevo en un momento.",
      );
    }
    throw new Error("No pudimos conectar con el servidor para descargar.");
  }
  if (!res.ok) throw new Error(`Descarga fallida (${res.status})`);

  const blob = await res.blob();
  const cd = res.headers.get("Content-Disposition") ?? "";
  const nombre = cd.match(/filename="?([^"]+)"?/)?.[1] ?? fallbackNombre;
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nombre;
  a.click();
  URL.revokeObjectURL(url);
}
