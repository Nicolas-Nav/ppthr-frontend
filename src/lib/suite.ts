// Estructura de la Suite RR.HH. (vista del Cliente Suite). En el MVP solo está
// activo el Marco Estratégico (riel derecho), junto con Diagnóstico e Informes.
// Los módulos de las 8 dimensiones se muestran como referencia del producto:
// `disponible: true` = punto verde; el resto = "Próximamente". Ninguno es
// funcional todavía. Fuente única para el sidebar, el riel y las páginas.

export interface Modulo {
  nombre: string;
  disponible?: boolean; // true = punto verde; else "Próximamente"
}
export interface Dimension {
  slug: string;
  numero: number;
  nombre: string;
  modulos: Modulo[];
}

// Genera N módulos placeholder ("Módulo 1", …) para las dimensiones cuyos
// nombres reales aún no tenemos.
function placeholders(n: number): Modulo[] {
  return Array.from({ length: n }, (_, i) => ({ nombre: `Módulo ${i + 1}` }));
}

export const DIMENSIONES: Dimension[] = [
  { slug: "estructura-organizacional", numero: 1, nombre: "Estructura Organizacional", modulos: placeholders(4) },
  { slug: "compensaciones-beneficios", numero: 2, nombre: "Compensaciones y Beneficios", modulos: placeholders(4) },
  { slug: "desarrollo-organizacional", numero: 3, nombre: "Desarrollo Organizacional", modulos: placeholders(7) },
  { slug: "politicas-rrhh", numero: 4, nombre: "Políticas de RR.HH.", modulos: placeholders(1) },
  { slug: "relaciones-laborales", numero: 5, nombre: "Relaciones Laborales", modulos: placeholders(2) },
  { slug: "biblioteca-documental", numero: 6, nombre: "Biblioteca y Gestor Documental", modulos: placeholders(2) },
  { slug: "servicios-transitorios", numero: 7, nombre: "Servicios Transitorios", modulos: placeholders(1) },
  { slug: "cuadro-de-mando", numero: 8, nombre: "Cuadro de Mando / Indicadores", modulos: placeholders(1) },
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
      { nombre: "Marco Estratégico", href: "/marco" },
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
