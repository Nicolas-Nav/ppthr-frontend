"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { sesionActiva, type Rol } from "@/lib/auth";

/**
 * Guard de layout: solo renderiza a los hijos si hay sesión activa con el rol
 * requerido. Si no, redirige a /login. La seguridad real la hace el backend
 * (verifica el JWT en cada request); esto es el control de la UI.
 */
export function AuthGuard({
  rol,
  children,
}: {
  rol: Rol;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [autorizado, setAutorizado] = useState(false);

  useEffect(() => {
    const sesion = sesionActiva();
    if (!sesion || sesion.rol !== rol) {
      router.replace("/login");
    } else {
      setAutorizado(true);
    }
  }, [rol, router]);

  if (!autorizado) {
    return (
      <div className="flex min-h-screen flex-1 items-center justify-center bg-paper">
        <p className="text-sm text-muted">Verificando sesión…</p>
      </div>
    );
  }
  return <>{children}</>;
}
