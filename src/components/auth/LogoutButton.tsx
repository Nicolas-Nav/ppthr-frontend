"use client";

import { useRouter } from "next/navigation";
import { cerrarSesion } from "@/lib/auth";

export function LogoutButton({ className }: { className?: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => {
        // Se avisa al backend para que revoque el refresh: si solo se olvidara
        // la sesión de este lado, quien tuviera la cookie podría seguir
        // renovándola durante días.
        void cerrarSesion().finally(() => router.replace("/login"));
      }}
      className={className}
    >
      Cerrar sesión
    </button>
  );
}
