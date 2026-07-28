import type { ReactNode } from "react";

// Íconos de línea (24×24, stroke currentColor) para las dimensiones y el riel de
// la Suite. Mismo lenguaje visual que DimensionIcon/brand. La clave viene de
// `icono` en lib/suite.ts.
const PATHS: Record<string, ReactNode> = {
  // ── Dimensiones ──
  organigrama: (
    <>
      <rect x="9" y="3" width="6" height="4.5" rx="1" />
      <rect x="3" y="15.5" width="6" height="4.5" rx="1" />
      <rect x="15" y="15.5" width="6" height="4.5" rx="1" />
      <path d="M12 7.5v3.5M6 15.5V13h12v2.5M12 11v2.5" />
    </>
  ),
  dinero: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M14.6 9.4c-.5-.9-1.4-1.4-2.6-1.4-1.5 0-2.6.8-2.6 1.9 0 2.6 5.4 1.3 5.4 3.9 0 1.1-1.1 1.9-2.8 1.9-1.3 0-2.3-.6-2.8-1.5M12 6.3v11.4" />
    </>
  ),
  desarrollo: (
    <>
      <circle cx="9" cy="8" r="3" />
      <path d="M3.5 20a5.5 5.5 0 0 1 11 0" />
      <path d="M16 10l2.2 2.2L22 8" />
    </>
  ),
  politicas: (
    <>
      <path d="M7 3h7l4 4v14a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z" />
      <path d="M13 3v5h5" />
      <path d="M9.5 14.5l1.5 1.5 3-3.5" />
    </>
  ),
  relaciones: (
    <>
      <path d="M12 4v16M6 8h12" />
      <path d="M6 8l-2.5 5a2.5 2.5 0 0 0 5 0L6 8zM18 8l-2.5 5a2.5 2.5 0 0 0 5 0L18 8z" />
      <path d="M9 20h6" />
    </>
  ),
  biblioteca: (
    <>
      <path d="M4 5a1 1 0 0 1 1-1h5v16H5a1 1 0 0 1-1-1V5z" />
      <path d="M10 4h5a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-5" />
      <path d="M18.5 6l1.6.4a1 1 0 0 1 .7 1.2l-3 12" />
    </>
  ),
  transitorios: (
    <>
      <circle cx="8.5" cy="8" r="2.8" />
      <path d="M3.5 19a5 5 0 0 1 10 0" />
      <circle cx="17" cy="9.5" r="2.3" />
      <path d="M15 19a4.5 4.5 0 0 1 6.5-4" />
    </>
  ),
  cuadro: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <path d="M8 16v-4M12 16v-7M16 16v-2" />
    </>
  ),
  // ── Riel ──
  "centro-mando": (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 12l4-4" />
      <path d="M4 12h2M18 12h2M12 4v2" />
      <circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none" />
    </>
  ),
  datos: (
    <>
      <ellipse cx="12" cy="6" rx="7" ry="3" />
      <path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6" />
      <path d="M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6" />
    </>
  ),
  personas: (
    <>
      <circle cx="9" cy="8" r="3" />
      <path d="M3.5 20a5.5 5.5 0 0 1 11 0" />
      <path d="M16 5.2a3 3 0 0 1 0 5.6M18 20a5.5 5.5 0 0 0-3-4.9" />
    </>
  ),
  arquitectura: (
    <>
      <rect x="9.5" y="3" width="5" height="4" rx="1" />
      <rect x="3" y="10" width="5" height="4" rx="1" />
      <rect x="16" y="10" width="5" height="4" rx="1" />
      <rect x="9.5" y="17" width="5" height="4" rx="1" />
      <path d="M12 7v3M5.5 14v1.5h13V14M12 15v2" />
    </>
  ),
  diagnostico: (
    <>
      <path d="M3 12h3l2.5-6 4 12 2.5-6H21" />
    </>
  ),
  marco: (
    <>
      <path d="M5 21V4" />
      <path d="M5 4h11l-1.5 3.5L16 11H5" />
    </>
  ),
  informes: (
    <>
      <path d="M7 3h7l4 4v14a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z" />
      <path d="M13 3v5h5" />
      <path d="M9 13h6M9 16.5h6M9 9.5h2" />
    </>
  ),
  plan: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="4.5" />
      <circle cx="12" cy="12" r="1" fill="currentColor" stroke="none" />
    </>
  ),
  denuncias: (
    <>
      <path d="M12 3l7 3v5c0 4.6-3 7.8-7 9-4-1.2-7-4.4-7-9V6l7-3z" />
      <path d="M12 8.5v4M12 15.5h.01" />
    </>
  ),
  inclusion: (
    <>
      <circle cx="12" cy="5" r="1.8" />
      <path d="M5 9h14M12 8v5M12 13l-3 7M12 13l3 7" />
    </>
  ),
  procesos: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="2" />
      <path d="M8.5 12l2.2 2.2L16 9" />
    </>
  ),
};

export function IconoSuite({
  nombre,
  className,
}: {
  nombre: string;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      {PATHS[nombre] ?? PATHS.cuadro}
    </svg>
  );
}
