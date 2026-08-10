export type TipoRespuesta = "ESCALA_1_5" | "CUMPLIMIENTO" | "FACTUAL";
export type EstiloEscala = "UNO_A_CINCO" | "SI_PARCIAL_NO";
export type ValorCumplimiento = "CUMPLE" | "NO_CUMPLE" | "PARCIAL" | "NA";
export type EstadoDiagnostico = "FORMULARIO" | "INICIADO" | "COMPLETADO";
export type TipoInforme = "EJECUTIVO" | "HOJA_RUTA" | "GANTT";
export type EstadoInforme = "GENERADO" | "ACTIVADO";

export interface Empresa {
  id: number;
  razonSocial: string;
  rut: string;
  tamano: string;
  sector: string;
  rubro: string;
  nTrabajadores: number;
  contacto: string;
  correo: string;
  region: string;
  // Opcionales en el backend (String? en Empresa): teléfono, y —solo cuando
  // sector = "Servicios"— el área del servicio y la industria a la que atiende.
  telefono: string | null;
  areaServicio: string | null;
  industriaCliente: string | null;
}

/** Datos que envía el formulario público para crear una empresa (POST /empresas). */
export interface CreateEmpresaInput {
  razonSocial: string;
  rut: string;
  tamano: string;
  sector: string;
  rubro: string;
  nTrabajadores: number;
  contacto: string;
  correo: string;
  region: string;
  // Opcionales: se envían solo si el usuario los completó.
  telefono?: string;
  areaServicio?: string;
  industriaCliente?: string;
}

export interface Pregunta {
  id: number;
  dimension: string;
  subarea: string;
  texto: string;
  tipoRespuesta: TipoRespuesta;
  estiloEscala: EstiloEscala | null;
  orden: number;
}

export interface Diagnostico {
  id: number;
  empresaId: number;
  estado: EstadoDiagnostico;
  madurezGlobalPct: number | null;
  nivelGlobal: number | null;
  tokenContinuacion: string;
}

export interface DimensionResultado {
  dimension: string;
  porcentaje: number;
  nivel: number;
}
