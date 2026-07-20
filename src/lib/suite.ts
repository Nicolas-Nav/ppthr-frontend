// Estructura de la Suite RR.HH. (vista del Cliente Suite). Tomada de la
// referencia de diseño. En el MVP solo están activos Marco Estratégico,
// Diagnóstico e Informes; el resto queda en vista previa (gris). Fuente única
// para el sidebar, el riel derecho y las páginas de dimensión.

export interface Dimension {
  slug: string;
  numero: number;
  nombre: string;
  nModulos: number;
}

// Las 8 dimensiones del panel izquierdo (todas en vista previa por ahora).
export const DIMENSIONES: Dimension[] = [
  { slug: "estructura-organizacional", numero: 1, nombre: "Estructura Organizacional", nModulos: 4 },
  { slug: "compensaciones-beneficios", numero: 2, nombre: "Compensaciones y Beneficios", nModulos: 4 },
  { slug: "desarrollo-organizacional", numero: 3, nombre: "Desarrollo Organizacional", nModulos: 7 },
  { slug: "politicas-rrhh", numero: 4, nombre: "Políticas de RR.HH.", nModulos: 1 },
  { slug: "relaciones-laborales", numero: 5, nombre: "Relaciones Laborales", nModulos: 2 },
  { slug: "biblioteca-documental", numero: 6, nombre: "Biblioteca y Gestor Documental", nModulos: 2 },
  { slug: "servicios-transitorios", numero: 7, nombre: "Servicios Transitorios", nModulos: 1 },
  { slug: "cuadro-de-mando", numero: 8, nombre: "Cuadro de Mando / Indicadores", nModulos: 1 },
];

export function dimensionPorSlug(slug: string): Dimension | undefined {
  return DIMENSIONES.find((d) => d.slug === slug);
}

// Riel derecho: accesos agrupados. Un item con `href` está activo (MVP); sin
// `href` queda en gris (vista previa).
export interface RielItem {
  nombre: string;
  href?: string;
}
export interface RielGrupo {
  titulo: string;
  items: RielItem[];
}

export const RIEL: RielGrupo[] = [
  { titulo: "Inteligencia", items: [{ nombre: "Centro de Mando" }] },
  {
    titulo: "Empresa",
    items: [
      { nombre: "Maestro de Datos" },
      { nombre: "Personas" },
      { nombre: "Arquitectura Organizacional" },
    ],
  },
  {
    titulo: "Estrategia",
    items: [
      { nombre: "Diagnóstico de Madurez", href: "/mi-diagnostico" },
      { nombre: "Marco Estratégico", href: "/marco-estrategico" },
      { nombre: "Mis Informes", href: "/mis-informes" },
      { nombre: "Plan Estratégico" },
      { nombre: "Canal de Denuncias" },
    ],
  },
  {
    titulo: "Cumplimiento y Continuidad",
    items: [{ nombre: "Inclusión Laboral" }, { nombre: "Procesos Críticos" }],
  },
];
