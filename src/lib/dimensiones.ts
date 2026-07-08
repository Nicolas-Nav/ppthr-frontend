/**
 * Las ocho dimensiones que evalúa el diagnóstico.
 * Nombres y descripciones tomados del mockup del diagnóstico (pantalla de intro).
 * El `slug` corresponde al icono en DimensionIcon.
 */

export interface Dimension {
  slug:
    | "cumplimiento"
    | "marco"
    | "estructura"
    | "compensaciones"
    | "desarrollo"
    | "politicas"
    | "relaciones"
    | "cuadro";
  nombre: string;
  descripcion: string;
}

export const dimensiones: Dimension[] = [
  {
    slug: "cumplimiento",
    nombre: "Cumplimiento legal",
    descripcion:
      "Contratos, reglamento interno y obligaciones de la Dirección del Trabajo al día.",
  },
  {
    slug: "marco",
    nombre: "Marco Estratégico",
    descripcion: "Visión, misión y rol de RR.HH. alineados al negocio.",
  },
  {
    slug: "estructura",
    nombre: "Estructura Organizacional",
    descripcion: "Organigrama, cargos y descriptores de funciones.",
  },
  {
    slug: "compensaciones",
    nombre: "Compensaciones y Beneficios",
    descripcion: "Bandas salariales, equidad interna y beneficios.",
  },
  {
    slug: "desarrollo",
    nombre: "Desarrollo Organizacional",
    descripcion: "Selección, desempeño, capacitación y talento.",
  },
  {
    slug: "politicas",
    nombre: "Políticas de RR.HH.",
    descripcion: "Reglas claras y formalizadas para todos.",
  },
  {
    slug: "relaciones",
    nombre: "Relaciones Laborales",
    descripcion: "Clima, sindicatos y prevención de conflictos.",
  },
  {
    slug: "cuadro",
    nombre: "Cuadro de Mando",
    descripcion: "Indicadores para decidir con datos.",
  },
];
