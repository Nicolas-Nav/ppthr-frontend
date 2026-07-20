"use client";

import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { LogoutButton } from "@/components/auth/LogoutButton";

// Barra superior de la Suite (navy). El buscador y las notificaciones son
// visuales por ahora (marcadores para la etapa siguiente).
export function SuiteTopbar() {
  return (
    <header className="sticky top-0 z-30 flex items-center gap-4 border-b border-white/10 bg-navy-900 px-6 py-3 text-ondark">
      <div className="flex items-center gap-3">
        <Logo variant="light" height={28} />
        <span className="hidden text-[11px] font-semibold uppercase tracking-[0.14em] text-ondark-soft sm:block">
          Gestión integral de personas
        </span>
      </div>

      <div className="ml-2 hidden items-center rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 md:flex">
        <span className="text-[10px] font-semibold uppercase tracking-wide text-ondark-soft">
          Empresa
        </span>
        <span className="ml-2 text-[13px] font-semibold text-ondark">
          Mi Empresa
        </span>
      </div>

      <div
        className="hidden flex-1 items-center rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-[13px] text-ondark-soft lg:flex"
        title="Búsqueda — próximamente"
      >
        Buscar persona por nombre o RUT…
      </div>

      <div className="ml-auto flex items-center gap-2">
        <Link
          href="/portada"
          className="rounded-lg border border-white/15 px-3 py-1.5 text-[13px] font-semibold text-ondark-soft transition-colors hover:bg-white/5 hover:text-ondark"
        >
          Portada
        </Link>
        <LogoutButton className="rounded-lg px-3 py-1.5 text-[13px] font-semibold text-ondark-soft transition-colors hover:bg-white/5 hover:text-ondark" />
      </div>
    </header>
  );
}
