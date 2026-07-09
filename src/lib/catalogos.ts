/**
 * Catálogos del formulario de empresa.
 *
 * Por ahora viven en el frontend como valores fijos. Las regiones deberían
 * migrar a un catálogo en la base de datos (modelo `Region` + `GET /regiones`)
 * cuando se toque backend; hoy `Empresa.region` es un String libre.
 */

export const regiones: string[] = [
  "Arica y Parinacota",
  "Tarapacá",
  "Antofagasta",
  "Atacama",
  "Coquimbo",
  "Valparaíso",
  "Metropolitana de Santiago",
  "Libertador General Bernardo O'Higgins",
  "Maule",
  "Ñuble",
  "Biobío",
  "La Araucanía",
  "Los Ríos",
  "Los Lagos",
  "Aysén del General Carlos Ibáñez del Campo",
  "Magallanes y de la Antártica Chilena",
];

export interface OpcionTamano {
  valor: string;
  rango: string;
}

export const tamanos: OpcionTamano[] = [
  { valor: "Microempresa", rango: "1 a 9 trabajadores" },
  { valor: "Pequeña", rango: "10 a 49 trabajadores" },
  { valor: "Mediana", rango: "50 a 199 trabajadores" },
  { valor: "Grande", rango: "200 o más trabajadores" },
];

export const sectores: string[] = [
  "Comercio",
  "Servicios",
  "Industria y manufactura",
  "Construcción",
  "Agricultura y pesca",
  "Minería",
  "Transporte y logística",
  "Tecnología",
  "Salud",
  "Educación",
  "Turismo y gastronomía",
  "Otro",
];

/**
 * Campos condicionales que aparecen solo cuando el sector es "Servicios".
 * Tomados del mockup del diagnóstico.
 */
export const SECTOR_SERVICIOS = "Servicios";

export const areasServicio: string[] = [
  "Consultoría",
  "Legal / Jurídico",
  "Contabilidad / Auditoría",
  "Ingeniería",
  "Arquitectura",
  "Marketing / Publicidad",
  "Seguridad y vigilancia",
  "Aseo y servicios generales",
  "Arriendo / servicios de maquinaria",
  "Electricidad e instalaciones",
  "Mantención industrial",
  "Ventas / comercialización",
  "Call center / contact center",
  "RR.HH. / EST (suministro de personal)",
  "Logística / bodegaje",
  "Otro",
];

export const industriasServicio: string[] = [
  "Minería",
  "Energía",
  "Construcción",
  "Industria / Manufactura",
  "Agroindustria / Agrícola / Pesca",
  "Retail / Comercio",
  "Servicios financieros",
  "Salud",
  "Sector público",
  "Transversal / Varias industrias",
  "Otra",
];
