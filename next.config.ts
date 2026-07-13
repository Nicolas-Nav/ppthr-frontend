import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Reenvía /api/* al backend local. Así el navegador SOLO habla con un
  // origen (el de Next.js) y es Next quien reenvía server-a-server al
  // backend en localhost:3001 — necesario para poder mostrar la app vía un
  // único túnel de ngrok (el navegador del cliente no puede llegar a
  // "localhost:3001" de la máquina del desarrollador, pero si accede
  // relativo a "/api" en el mismo origen ngrok, Next.js reenvía la petición
  // desde ESTA máquina, donde localhost:3001 sí existe). Sin esto, CORS
  // también rechazaría el origen de ngrok (CORS_ORIGIN del backend solo
  // permite localhost:3000).
  // TODO(borrar en prod): en producción NEXT_PUBLIC_API_URL apunta directo
  // al dominio real del backend y este rewrite queda sin uso; se puede
  // quitar entonces si se prefiere no mantenerlo.
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: "http://localhost:3001/:path*",
      },
    ];
  },
};

export default nextConfig;
