"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/brand/Logo";
import { LogoutButton } from "@/components/auth/LogoutButton";
import {
  suscribirSesion,
  snapshotSesion,
  snapshotSesionServidor,
} from "@/lib/auth";

const ITEMS = [
  { href: "/empresas", label: "Empresas" },
  { href: "/reportes", label: "Reportes" },
  { href: "/configuracion", label: "Configuración" },
];

function inicialDe(nombre: string): string {
  return nombre.trim().charAt(0).toUpperCase() || "?";
}

export function Sidebar() {
  const pathname = usePathname();
  // Sesión desde el store externo (localStorage): el servidor devuelve null
  // para no romper la hidratación y el cliente sincroniza sin render en cascada.
  const sesion = useSyncExternalStore(
    suscribirSesion,
    snapshotSesion,
    snapshotSesionServidor,
  );

  return (
    <aside className="sticky top-0 flex h-screen w-60 flex-none flex-col self-start bg-navy-900 text-ondark">
      <div className="px-6 py-7">
        <div className="flex justify-center">
          <Logo variant="light" height={42} />
        </div>
        <p className="mt-3 text-center text-[11px] font-semibold uppercase tracking-[0.16em] text-ondark-soft">
          Administración
        </p>
      </div>

      <nav className="flex flex-1 flex-col gap-1 px-3">
        {ITEMS.map((item) => {
          const activo = pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                activo
                  ? "bg-emerald-500 text-navy-900"
                  : "text-ondark-soft hover:bg-white/5 hover:text-ondark"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-white/10 px-3 py-4">
        {sesion && (
          <div className="mb-2 flex items-center gap-2.5 px-3 py-2">
            <span className="flex h-8 w-8 flex-none items-center justify-center rounded-lg bg-emerald-500 font-display text-[12px] font-bold text-navy-900">
              {inicialDe(sesion.nombre)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-[13px] font-semibold text-ondark">
                {sesion.nombre}
              </p>
              <p className="truncate text-[11px] text-ondark-soft">
                {sesion.rol === "ADMIN" ? "Administrador" : "Empresa"}
              </p>
            </div>
          </div>
        )}
        <LogoutButton className="w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium text-ondark-soft transition-colors hover:bg-white/5 hover:text-ondark" />
      </div>
    </aside>
  );
}
