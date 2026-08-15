import type { NextConfig } from "next";

// El backend vive en otro origen en producción (Cloud Run), así que la CSP
// tiene que dejar salir el fetch hacia él. En dev no está definido y todo pasa
// por el rewrite /api, que es mismo origen.
const API = process.env.NEXT_PUBLIC_API_URL ?? "";

// React usa eval() SOLO en desarrollo, para reconstruir en el navegador las
// trazas de error que vienen del servidor. Sin 'unsafe-eval' la consola se
// llena de "eval() is not supported in this environment" y se pierden esas
// trazas justo cuando más sirven. En producción React no usa eval, así que la
// política se queda estricta donde importa.
const EN_DESARROLLO = process.env.NODE_ENV === "development";

// Content-Security-Policy. Es la red de contención ante un XSS: sin ella, un
// solo script inyectado puede leer el JWT de localStorage y exfiltrarlo
// (hallazgo F-02 del análisis de seguridad).
//
// 'unsafe-inline' en script-src es la política PERMISIVA, la que sigue vigente
// mientras la estricta (con nonce, en src/proxy.ts) va en Report-Only. Cuando se
// active CSP_OBLIGATORIA=true, esta deja de emitirse para no solaparse con
// aquella. En style-src es permanente: Tailwind v4 y next/font inyectan estilos
// inline y no admiten nonce.
const CSP = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${EN_DESARROLLO ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  // data: para los PNG embebidos; blob: para las descargas que arma el
  // navegador (jsPDF, docx, y el createObjectURL de descargarArchivo).
  "img-src 'self' data: blob:",
  // next/font descarga y auto-hospeda las fuentes en el build: no hace falta
  // abrir fonts.gstatic.com.
  "font-src 'self' data:",
  `connect-src 'self'${API ? ` ${API}` : ""}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "upgrade-insecure-requests",
].join("; ");

// Con la CSP estricta ya obligatoria, esta sobra: dos cabeceras se aplican a la
// vez y la intersección confunde a quien depure una violación.
const CSP_ESTRICTA_ACTIVA = process.env.CSP_OBLIGATORIA === "true";

const CABECERAS_SEGURIDAD = [
  ...(CSP_ESTRICTA_ACTIVA
    ? []
    : [{ key: "Content-Security-Policy", value: CSP }]),
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=()",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=15552000; includeSubDomains",
  },
];

const nextConfig: NextConfig = {
  // Salida "standalone": Next empaqueta server.js + solo las deps usadas en
  // .next/standalone, lo que permite una imagen Docker mínima para Cloud Run.
  output: "standalone",

  // Cabecera "X-Powered-By: Next.js": versión del framework servida en cada
  // respuesta, gratis para quien busque exploits conocidos.
  poweredByHeader: false,

  async headers() {
    return [
      { source: "/:path*", headers: CABECERAS_SEGURIDAD },
      // Estas rutas muestran datos personales identificados solo por un token
      // en la URL. Nunca deben quedar en una caché compartida (hoy no hay CDN
      // delante de Cloud Run, pero el día que la haya esto ya está puesto).
      {
        source: "/resultados/:path*",
        headers: [{ key: "Cache-Control", value: "no-store, max-age=0" }],
      },
      {
        source: "/encuesta/:path*",
        headers: [{ key: "Cache-Control", value: "no-store, max-age=0" }],
      },
    ];
  },

  // Reenvía /api/* al backend local. Así el navegador SOLO habla con un
  // origen (el de Next.js) y es Next quien reenvía server-a-server al
  // backend en localhost:3001.
  // Si NEXT_PUBLIC_API_URL está definido (prod, backend en su propio dominio)
  // el navegador va directo y no hace falta proxy.
  async rewrites() {
    if (process.env.NEXT_PUBLIC_API_URL) return [];
    // El puerto se puede cambiar con BACKEND_LOCAL_URL: 3001 choca con otros
    // proyectos y, sobre todo, la sesión por cookie solo funciona en local si
    // frontend y backend comparten origen a través de este rewrite.
    const backend = process.env.BACKEND_LOCAL_URL ?? "http://localhost:3001";
    return [
      {
        source: "/api/:path*",
        destination: `${backend}/:path*`,
      },
    ];
  },
};

export default nextConfig;
