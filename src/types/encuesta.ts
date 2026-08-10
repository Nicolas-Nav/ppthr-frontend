export type TipoRespuesta = "ESCALA_1_5" | "CUMPLIMIENTO" | "FACTUAL";
export type TipoFactual = "BOOLEANO" | "SELECCION" | "NUMERICO";
export type ValorCumplimiento = "CUMPLE" | "NO_CUMPLE" | "PARCIAL" | "NA";
/** Estilo de render de una pregunta ESCALA_1_5: 5 botones o Sí/Parcial/No (5/3/1). */
export type EstiloEscala = "UNO_A_CINCO" | "SI_PARCIAL_NO";

/** Una pregunta tal como la devuelve GET /encuestas/:token/progreso (ya visible). */
export interface PreguntaProgreso {
  id: number;
  dimension: string;
  subarea: string;
  texto: string;
  tipoRespuesta: TipoRespuesta;
  estiloEscala: EstiloEscala | null;
  orden: number;
  tipoFactual: TipoFactual | null;
  opciones: string[];
  nota: string | null;
  articuloLegal: string | null;
  gravedad: string | null;
  multaUtmMin: number | null;
  multaUtmMax: number | null;
  /** Cumplimiento Legal: la 3a opcion es "No aplica" (NA) en vez de "Parcial". */
  permiteNoAplica: boolean;
  preguntaCondicionId: number | null;
  respondida: boolean;
  valorEscala: number | null;
  valorCumplimiento: ValorCumplimiento | null;
  valorFactual: string | null;
}

export interface DimensionProgreso {
  dimension: string;
  totalPreguntas: number;
  totalRespondidas: number;
  porcentajeAvance: number;
  preguntas: PreguntaProgreso[];
}

export interface Progreso {
  totalPreguntas: number;
  totalRespondidas: number;
  porcentajeAvance: number;
  dimensiones: DimensionProgreso[];
  /** Multa de preguntas de Cumplimiento Legal ocultas por un gate porque su
   * control quedó en "No cumple" (ej. sin RIOHS no se puede depositarlo) —
   * cuentan en la exposición aunque nunca aparezcan en `dimensiones`. */
  multaImplicita: { min: number; max: number };
}

/** Cuerpo de POST /encuestas/:token/respuestas (solo uno de los tres valores). */
export interface GuardarRespuestaInput {
  preguntaId: number;
  valorEscala?: number;
  valorCumplimiento?: ValorCumplimiento;
  valorFactual?: string;
}

export type GateTipo = "MOSTRAR_SI" | "OCULTAR_SI";

/** Pregunta del banco completo (GET /preguntas), incluye las ocultas y su gate. */
export interface PreguntaBank {
  id: number;
  dimension: string;
  subarea: string;
  texto: string;
  tipoRespuesta: TipoRespuesta;
  estiloEscala: EstiloEscala | null;
  orden: number;
  tipoFactual: TipoFactual | null;
  opciones: string[];
  nota: string | null;
  articuloLegal: string | null;
  gravedad: string | null;
  multaUtmMin: number | null;
  multaUtmMax: number | null;
  /** Cumplimiento Legal: la 3a opcion es "No aplica" (NA) en vez de "Parcial". */
  permiteNoAplica: boolean;
  preguntaCondicionId: number | null;
  gateTipo: GateTipo | null;
  gateValores: string[];
}

/** Respuesta local a una pregunta (solo uno de los tres valores aplica). */
export interface Respuesta {
  valorEscala?: number | null;
  valorCumplimiento?: ValorCumplimiento | null;
  valorFactual?: string | null;
}
