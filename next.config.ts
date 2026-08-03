import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Salida "standalone": Next empaqueta server.js + solo las deps usadas en
  // .next/standalone, lo que permite una imagen Docker mínima para Cloud Run.
  output: "standalone",

  // Next.js 16 bloquea por defecto las peticiones cross-origin al servidor
  // de dev (assets, RSC payload, WebSocket de HMR) que no vengan de
  // "localhost". Sin esto, al entrar por el túnel de ngrok la hidratación
  // queda rota a medias (el HTML inicial carga, pero React nunca termina de
  // "engancharse": los formularios caen al submit nativo del navegador,
  // que recarga la página en vez de llamar a la API). El comodín cubre que
  // ngrok a veces asigna un dominio nuevo.
  allowedDevOrigins: [
    "unexempt-chromatically-catina.ngrok-free.dev",
    "*.ngrok-free.dev",
    "*.ngrok-free.app",
  ],

  // Reenvía /api/* al backend local. Así el navegador SOLO habla con un
  // origen (el de Next.js) y es Next quien reenvía server-a-server al
  // backend en localhost:3001 — necesario para poder mostrar la app vía un
  // único túnel de ngrok (el navegador del cliente no puede llegar a
  // "localhost:3001" de la máquina del desarrollador, pero si accede
  // relativo a "/api" en el mismo origen ngrok, Next.js reenvía la petición
  // desde ESTA máquina, donde localhost:3001 sí existe). Sin esto, CORS
  // también rechazaría el origen de ngrok (CORS_ORIGIN del backend solo
  // permite localhost:3000).
  // Si NEXT_PUBLIC_API_URL está definido (prod con backend en su propio
  // dominio, p. ej. https://api.ppthr.cl) el navegador va directo y no hace
  // falta proxy. Si NO está definido (dev local, o demo por ngrok con build de
  // producción) se proxea /api → backend en :3001 para servir todo desde un
  // solo origen.
  async rewrites() {
    if (process.env.NEXT_PUBLIC_API_URL) return [];
    return [
      {
        source: "/api/:path*",
        destination: "http://localhost:3001/:path*",
      },
    ];
  },
};

export default nextConfig;
