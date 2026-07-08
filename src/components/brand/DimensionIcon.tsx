import type { Dimension } from "@/lib/dimensiones";

interface DimensionIconProps {
  slug: Dimension["slug"];
  className?: string;
}

/**
 * Iconos de línea a medida para las ocho dimensiones. Trazo uniforme,
 * sin relleno, heredan el color del texto (`currentColor`).
 */
export function DimensionIcon({ slug, className }: DimensionIconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[slug]}
    </svg>
  );
}

const paths: Record<Dimension["slug"], React.ReactNode> = {
  // Escudo con verificación: cumplimiento legal
  cumplimiento: (
    <>
      <path d="M12 3 5 6v5.5c0 4 3 6.8 7 8 4-1.2 7-4 7-8V6l-7-3Z" />
      <path d="m9 11.5 2 2 3.5-3.8" />
    </>
  ),
  // Diana: marco estratégico
  marco: (
    <>
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="3.5" />
      <path d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3" />
    </>
  ),
  // Organigrama: estructura
  estructura: (
    <>
      <rect x="9.5" y="3" width="5" height="4" rx="1" />
      <rect x="3.5" y="15" width="5" height="4" rx="1" />
      <rect x="15.5" y="15" width="5" height="4" rx="1" />
      <path d="M12 7v4M6 15v-2h12v2" />
    </>
  ),
  // Billete con moneda: compensaciones
  compensaciones: (
    <>
      <rect x="2.5" y="6.5" width="19" height="11" rx="1.5" />
      <circle cx="12" cy="12" r="2.5" />
      <path d="M5.5 9.5h.01M18.5 14.5h.01" />
    </>
  ),
  // Escalones ascendentes con flecha: desarrollo
  desarrollo: (
    <>
      <path d="M3 20h4v-4H3M10 20h4v-8h-4M17 20h4v-12h-4" />
      <path d="m15 6 3-2 2 3" />
    </>
  ),
  // Documento con reglas: políticas
  politicas: (
    <>
      <path d="M6 3h8l4 4v14H6Z" />
      <path d="M14 3v4h4" />
      <path d="M9 12h6M9 15.5h6M9 8.5h2" />
    </>
  ),
  // Dos personas: relaciones laborales
  relaciones: (
    <>
      <circle cx="8.5" cy="8" r="2.5" />
      <circle cx="16" cy="9" r="2" />
      <path d="M4 19v-1a4.5 4.5 0 0 1 9 0v1" />
      <path d="M14 19v-.5a4 4 0 0 1 6-3.4" />
    </>
  ),
  // Medidor: cuadro de mando
  cuadro: (
    <>
      <path d="M4 15a8 8 0 0 1 16 0" />
      <path d="M4 15h2M18 15h2M12 5v2" />
      <path d="m12 15 4-3.5" />
      <circle cx="12" cy="15" r="1.2" fill="currentColor" stroke="none" />
    </>
  ),
};
