"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { cargarSesion, sesionActiva, type Rol } from "@/lib/auth";

/**
 * Guard de layout: solo renderiza a los hijos si hay sesión activa con el rol
 * requerido. Si no, redirige a /login. La seguridad real la hace el backend
 * (verifica la cookie de sesión en cada request); esto es el control de la UI.
 *
 * Además cumple una función que el resto de la aplicación da por supuesta:
 * **bloquea el render hasta saber quién es el usuario**. La sesión ya no se lee
 * de localStorage sino que se le pregunta al servidor (la cookie es HttpOnly y
 * este código no puede leerla), así que es asíncrona. Todos los componentes de
 * dentro llaman a `sesionActiva()` de forma síncrona para sacar el
 * `clienteSuiteId`; si se les dejara montar antes de tiempo, verían `null` y
 * mostrarían un error de "no pudimos identificar tu empresa". Esperar acá evita
 * tener que volver asíncrono cada uno de esos componentes.
 */
export function AuthGuard({
  rol,
  children,
}: {
  rol: Rol;
  children: React.ReactNode;
}) {
  const router = useRouter();
  // undefined = aún preguntando. El server y el primer render del cliente
  // muestran lo mismo ("Verificando"), así que no hay desajuste de hidratación.
  const [estado, setEstado] = useState<"cargando" | "ok" | "sin-sesion">(
    "cargando",
  );

  useEffect(() => {
    let vivo = true;
    void cargarSesion().then((sesion) => {
      if (!vivo) return;
      setEstado(sesion && sesion.rol === rol ? "ok" : "sin-sesion");
    });
    return () => {
      vivo = false;
    };
  }, [rol]);

  useEffect(() => {
    if (estado === "sin-sesion") router.replace("/login");
  }, [estado, router]);

  if (estado !== "ok" || !sesionActiva()) {
    return (
      <div className="flex min-h-screen flex-1 items-center justify-center bg-paper">
        <p className="text-sm text-muted">Verificando sesión…</p>
      </div>
    );
  }
  return <>{children}</>;
}
