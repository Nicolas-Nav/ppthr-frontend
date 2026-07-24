import { api } from "./api";
import { sesionActiva } from "./auth";

// Módulos de la Suite que instrumentamos para el reporte de uso (G).
export type ModuloSuite =
  | "portada"
  | "dimension"
  | "marco"
  | "mi-diagnostico"
  | "mis-informes";

// Registra la apertura de un módulo. Es "fire-and-forget": no bloquea la vista
// ni muestra error si falla (es solo analítica interna). Solo se envía si hay
// sesión, porque el endpoint es protegido y asocia el evento al cliente Suite.
export function registrarUso(modulo: ModuloSuite): void {
  if (!sesionActiva()) return;
  void api.post("/eventos", { modulo }).catch(() => {});
}
