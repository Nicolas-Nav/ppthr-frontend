// Estructura de la Suite RR.HH. (vista del Cliente Suite). En el MVP solo está
// activo el Marco Estratégico (riel derecho), junto con Diagnóstico e Informes.
// Los módulos de las 8 dimensiones se muestran como referencia del producto con
// sus nombres reales: `disponible: true` = punto verde (parte del producto);
// el resto = "Próximamente". `icono` es la clave de IconoSuite. Fuente única
// para el sidebar, el riel y las páginas.

export interface Modulo {
  nombre: string;
  disponible?: boolean; // true = punto verde; else "Próximamente"
}
export interface Dimension {
  slug: string;
  numero: number;
  nombre: string;
  icono: string;
  modulos: Modulo[];
}

export const DIMENSIONES: Dimension[] = [
  {
    slug: "estructura-organizacional",
    numero: 1,
    nombre: "Estructura Organizacional",
    icono: "organigrama",
    modulos: [
      { nombre: "Organigrama" },
      { nombre: "Perfiles de Cargo" },
      { nombre: "Competencias" },
      { nombre: "Matriz de Competencias" },
    ],
  },
  {
    slug: "compensaciones-beneficios",
    numero: 2,
    nombre: "Compensaciones y Beneficios",
    icono: "dinero",
    modulos: [
      { nombre: "Modelo de Compensaciones" },
      { nombre: "Incentivos" },
      { nombre: "Beneficios" },
      { nombre: "Políticas" },
    ],
  },
  {
    slug: "desarrollo-organizacional",
    numero: 3,
    nombre: "Desarrollo Organizacional",
    icono: "desarrollo",
    modulos: [
      { nombre: "Encuestas" },
      { nombre: "Encuesta de Clima" },
      { nombre: "Evaluación de Desempeño" },
      { nombre: "Talento y Sucesión" },
      { nombre: "Capacitación" },
      { nombre: "Onboarding" },
      { nombre: "Reclutamiento" },
    ],
  },
  {
    slug: "politicas-rrhh",
    numero: 4,
    nombre: "Políticas de RR.HH.",
    icono: "politicas",
    modulos: [{ nombre: "Constructor de Políticas" }],
  },
  {
    slug: "relaciones-laborales",
    numero: 5,
    nombre: "Relaciones Laborales",
    icono: "relaciones",
    modulos: [
      { nombre: "Cumplimiento DT / Multas" },
      { nombre: "Gestión Sindical" },
    ],
  },
  {
    slug: "biblioteca-documental",
    numero: 6,
    nombre: "Biblioteca y Gestor Documental",
    icono: "biblioteca",
    modulos: [
      { nombre: "Repositorio Documental" },
      { nombre: "Plantillas y Firma" },
    ],
  },
  {
    slug: "servicios-transitorios",
    numero: 7,
    nombre: "Servicios Transitorios",
    icono: "transitorios",
    modulos: [{ nombre: "Servicios Transitorios (EST)" }],
  },
  {
    slug: "cuadro-de-mando",
    numero: 8,
    nombre: "Cuadro de Mando / Indicadores",
    icono: "cuadro",
    modulos: [{ nombre: "Dashboard Ejecutivo" }],
  },
];

export function dimensionPorSlug(slug: string): Dimension | undefined {
  return DIMENSIONES.find((d) => d.slug === slug);
}

// Escala tonal navy de mayor (i=0, más oscuro) a menor (más claro): interpola
// de navy-950 (#08111f) a un navy más claro (#2a4670). El texto va en claro, así
// que todos los tonos mantienen contraste. La usan el sidebar y la portada para
// que las 8 dimensiones compartan la misma gradación.
export function tonoNavy(i: number, n: number): string {
  const t = n > 1 ? i / (n - 1) : 0;
  const l = (a: number, b: number) => Math.round(a + (b - a) * t);
  return `rgb(${l(8, 42)} ${l(17, 70)} ${l(31, 112)})`;
}

// Riel derecho: accesos agrupados. Un item con `href` está activo (MVP); sin
// `href` queda en gris (vista previa). `icono` es la clave de IconoSuite.
export interface RielItem {
  nombre: string;
  icono: string;
  href?: string;
}
export interface RielGrupo {
  titulo: string;
  items: RielItem[];
}

export const RIEL: RielGrupo[] = [
  {
    titulo: "Inteligencia",
    items: [{ nombre: "Centro de Mando", icono: "centro-mando" }],
  },
  {
    titulo: "Empresa",
    items: [
      { nombre: "Maestro de Datos", icono: "datos" },
      { nombre: "Personas", icono: "personas" },
      { nombre: "Arquitectura Organizacional", icono: "arquitectura" },
    ],
  },
  {
    titulo: "Estrategia",
    items: [
      {
        nombre: "Diagnóstico de Madurez",
        icono: "diagnostico",
        href: "/mi-diagnostico",
      },
      { nombre: "Marco Estratégico", icono: "marco", href: "/marco" },
      { nombre: "Mis Informes", icono: "informes", href: "/mis-informes" },
      { nombre: "Plan Estratégico", icono: "plan" },
      { nombre: "Canal de Denuncias", icono: "denuncias" },
    ],
  },
  {
    titulo: "Cumplimiento y Continuidad",
    items: [
      { nombre: "Inclusión Laboral", icono: "inclusion" },
      { nombre: "Procesos Críticos", icono: "procesos" },
    ],
  },
];
