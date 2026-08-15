/**
 * Contenido de la "Guía por tamaño de empresa": buenas prácticas de RR.HH.
 * según el tamaño. Tomado del mockup del diagnóstico (benchmarks SHRM,
 * Bloomberg, Ley 20.416 y mercado chileno). Es material de referencia.
 */

export const guiaIntro =
  "No todas las áreas de RR.HH. pesan igual: dependen del tamaño. El cumplimiento legal es exigible siempre; lo estratégico se vuelve esencial al crecer.";
export const guiaFuente =
  "Basado en benchmarks de mercado (SHRM, Bloomberg, Ley 20.416 y avisos del mercado chileno).";

/* ---- 1 · Dotación de RR.HH. recomendada ---- */

export interface FilaDotacion {
  tamano: string;
  dotacion: string;
  modelo: string;
}

export const dotacion: FilaDotacion[] = [
  {
    tamano: "Micro (1–9)",
    dotacion: "Menos de 0,3 jornada",
    modelo: "Compartida con administración o finanzas, más asesoría externa",
  },
  {
    tamano: "Pequeña (10–49)",
    dotacion: "0,3 a 0,9 jornada",
    modelo:
      "Compartida o part-time; el primer cargo dedicado aparece cerca de los 40 trabajadores",
  },
  {
    tamano: "Mediana (50–199)",
    dotacion: "1 a 3",
    modelo:
      "Cargo dedicado que crece a equipo (generalista, selección, capacitación)",
  },
  {
    tamano: "Grande (200–499)",
    dotacion: "5 a 8 (aprox. 1 por cada 35 a 50)",
    modelo:
      "Jefatura de RR.HH. + generalistas + reclutador + capacitación (L&D) + administración de personal",
  },
  {
    tamano: "Corporativa (500–1.999)",
    dotacion: "1 por cada 80 a 100",
    modelo:
      "Gerencia de RR.HH. con sub-equipos (selección, capacitación, compensaciones, relaciones laborales, administración)",
  },
  {
    tamano: "Enterprise (2.000+)",
    dotacion: "1 por cada 100 a 150",
    modelo:
      "Modelo Ulrich: HRBP + Centros de Excelencia + Servicios Compartidos",
  },
];

/* ---- 2 · Qué se espera de cada área según el tamaño ---- */

export type Nivel = "L" | "E" | "R" | "O";

/** Columnas de la matriz; el índice calza con el orden de `niveles` en cada fila. */
export const columnasMatriz = [
  "Micro",
  "Pequeña",
  "Mediana",
  "Grande",
] as const;

export interface FilaMatriz {
  area: string;
  niveles: [Nivel, Nivel, Nivel, Nivel];
}

export const matriz: FilaMatriz[] = [
  {
    area: "Cumplimiento legal · Dirección del Trabajo",
    niveles: ["L", "L", "L", "L"],
  },
  { area: "Marco Estratégico", niveles: ["O", "R", "E", "E"] },
  { area: "Estructura Organizacional", niveles: ["O", "R", "E", "E"] },
  { area: "Compensaciones y Beneficios", niveles: ["O", "R", "E", "E"] },
  {
    area: "Desarrollo (capacitación, desempeño, clima)",
    niveles: ["O", "R", "E", "E"],
  },
  { area: "Políticas de RR.HH.", niveles: ["R", "R", "E", "E"] },
  { area: "Relaciones Laborales", niveles: ["O", "R", "E", "E"] },
  { area: "Cuadro de Mando · Indicadores", niveles: ["O", "O", "R", "E"] },
];

export const nivelInfo: Record<
  Nivel,
  { corto: string; label: string; desc: string }
> = {
  L: {
    corto: "Exigible por ley",
    label: "Exigible por ley",
    desc: "Una nota baja es una brecha crítica, con riesgo de multa.",
  },
  E: {
    corto: "Esencial",
    label: "Esencial",
    desc: "Se espera resuelto; una nota baja cuenta como brecha.",
  },
  R: {
    corto: "Recomendable",
    label: "Recomendable",
    desc: "Oportunidad de mejora, no crítica.",
  },
  O: {
    corto: "Opcional",
    label: "Opcional",
    desc: "No prioritario para ese tamaño; no se penaliza.",
  },
};

/* ---- 3 · Funciones del cargo de RR.HH. (núcleo operativo-legal) ---- */

export const funcionesIntro =
  "Este núcleo lo necesita toda empresa con trabajadores, sin importar el tamaño: es donde vive el cumplimiento y el riesgo de multa. En empresas chicas suele recaer en administración/finanzas o en asesoría externa.";

export interface Funcion {
  bloque: string;
  detalle: string;
}

export const funciones: Funcion[] = [
  {
    bloque: "Contratación y término",
    detalle:
      "Contratos, anexos, cartas y finiquitos; cálculo de indemnizaciones y vacaciones proporcionales; coordinación con la Dirección del Trabajo.",
  },
  {
    bloque: "Remuneraciones (nómina)",
    detalle:
      "Cálculo de sueldos, liquidaciones, horas extras, bonos y descuentos; pago oportuno.",
  },
  {
    bloque: "Previsional y tributario",
    detalle:
      "Cotizaciones AFP, salud y AFC (Previred); retenciones de impuesto; declaraciones en plazo.",
  },
  {
    bloque: "Licencias y asistencia",
    detalle:
      "Tramitación de licencias médicas; control de asistencia, atrasos, permisos, vacaciones y turnos (reloj o biométrico).",
  },
  {
    bloque: "Documental y sistemas",
    detalle:
      "Carpetas laborales físicas y digitales; base de datos; administración del sistema de RR.HH. (Buk, Talana) e indicadores.",
  },
  {
    bloque: "Beneficios y soporte",
    detalle:
      "Seguros complementarios y CCAF; orientación al trabajador; apoyo a clima y bienestar.",
  },
];

/** Mapea el `tamano` guardado en Empresa a la columna de la matriz (o -1). */
export function columnaDeTamano(tamano: string | null): number {
  switch (tamano) {
    case "Microempresa":
      return 0;
    case "Pequeña":
      return 1;
    case "Mediana":
      return 2;
    case "Grande":
      return 3;
    default:
      return -1;
  }
}
