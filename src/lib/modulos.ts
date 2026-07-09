import type { Dimension } from "@/lib/dimensiones";

/**
 * Mapea el string de dimensión que devuelve el backend a un nombre limpio,
 * su icono y su orden en la encuesta. Cumplimiento legal va primero, como en
 * el mockup; luego las siete dimensiones de gestión.
 */
export interface ModuloMeta {
  dimension: string; // string exacto que devuelve el backend
  nombre: string; // nombre para mostrar
  slug: Dimension["slug"];
}

// Orden según los datos de la encuesta (fase SUITE primero, FDT/Cumplimiento
// legal al final), tal como el mockup diagnostico.html.
export const modulos: ModuloMeta[] = [
  {
    dimension: "Marco Estratégico",
    nombre: "Marco Estratégico",
    slug: "marco",
  },
  {
    dimension: "Estructura Organizacional",
    nombre: "Estructura Organizacional",
    slug: "estructura",
  },
  {
    dimension: "Compensaciones y Beneficios",
    nombre: "Compensaciones y Beneficios",
    slug: "compensaciones",
  },
  {
    dimension: "Desarrollo Organizacional",
    nombre: "Desarrollo Organizacional",
    slug: "desarrollo",
  },
  {
    dimension: "Políticas de RRHH",
    nombre: "Políticas de RR.HH.",
    slug: "politicas",
  },
  {
    dimension: "Relaciones Laborales",
    nombre: "Relaciones Laborales",
    slug: "relaciones",
  },
  {
    dimension: "Cuadro de Mando · Indicadores",
    nombre: "Cuadro de Mando",
    slug: "cuadro",
  },
  {
    dimension: "Cumplimiento Legal y Fiscalización",
    nombre: "Cumplimiento legal",
    slug: "cumplimiento",
  },
];

export function metaDe(dimension: string): ModuloMeta {
  return (
    modulos.find((m) => m.dimension === dimension) ?? {
      dimension,
      nombre: dimension,
      slug: "marco",
    }
  );
}

/** Ordena las dimensiones del progreso según el orden de `modulos`. */
export function ordenDe(dimension: string): number {
  const i = modulos.findIndex((m) => m.dimension === dimension);
  return i === -1 ? modulos.length : i;
}

/** Niveles de la escala de madurez 1–5 (1 No existe → 5 Consolidado). */
export const escalaNiveles = [
  { valor: 1, nombre: "No existe" },
  { valor: 2, nombre: "Inicial" },
  { valor: 3, nombre: "Definido" },
  { valor: 4, nombre: "Gestionado" },
  { valor: 5, nombre: "Consolidado" },
] as const;
