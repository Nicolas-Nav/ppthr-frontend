import type { PreguntaProgreso, Progreso } from "@/types/encuesta";

/**
 * Estado de madurez de un conjunto de respuestas, tal como el dashboard del
 * mockup: cuántas maduras (nivel 4–5, cumple o no aplica), parciales (nivel 3)
 * y brechas (nivel 1–2, no cumple o parcial). Las FACTUAL no puntúan.
 */
export interface Stats {
  total: number;
  respondidas: number;
  maduro: number;
  parcial: number;
  brecha: number;
}

export function statsDe(preguntas: PreguntaProgreso[]): Stats {
  let respondidas = 0;
  let maduro = 0;
  let parcial = 0;
  let brecha = 0;

  for (const p of preguntas) {
    if (p.respondida) respondidas += 1;

    if (p.valorEscala != null) {
      if (p.valorEscala >= 4) maduro += 1;
      else if (p.valorEscala === 3) parcial += 1;
      else brecha += 1; // 1–2
    } else if (
      p.valorCumplimiento === "CUMPLE" ||
      p.valorCumplimiento === "NA"
    ) {
      // NA suma como cumple: la obligación no le aplica a esta empresa.
      maduro += 1;
    } else if (
      p.valorCumplimiento === "NO_CUMPLE" ||
      p.valorCumplimiento === "PARCIAL"
    ) {
      // PARCIAL es brecha: la obligación aplica y está a medias (y paga multa).
      brecha += 1;
    }
    // Las FACTUAL no puntúan.
  }

  return { total: preguntas.length, respondidas, maduro, parcial, brecha };
}

export function statsGlobales(prog: Progreso): Stats {
  return statsDe(prog.dimensiones.flatMap((d) => d.preguntas));
}
