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
  // La sesión vive en localStorage (solo cliente). Para no romper la hidratación
  // (el server no ve localStorage), el server y el PRIMER render de cliente
  // muestran lo mismo ("Verificando"); recién tras montar leemos la sesión.
  const [montado, setMontado] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMontado(true);
  }, []);

  const sesion = montado ? sesionActiva() : null;
  const autorizado = !!sesion && sesion.rol === rol;

  useEffect(() => {
    if (montado && !autorizado) router.replace("/login");
  }, [montado, autorizado, router]);

  if (!montado || !autorizado) {
    return (
      <div className="flex min-h-screen flex-1 items-center justify-center bg-paper">
        <p className="text-sm text-muted">Verificando sesión…</p>
      </div>
    );
  }
  return <>{children}</>;
}
