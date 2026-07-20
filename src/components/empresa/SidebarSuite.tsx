"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { DIMENSIONES } from "@/lib/suite";

// Panel izquierdo: las 8 dimensiones como tarjetas numeradas. Al pinchar una se
// navega a su página, que muestra sus módulos. Todas en vista previa (MVP).
export function SidebarSuite() {
  const pathname = usePathname();

  return (
    <aside className="w-64 flex-none space-y-1.5 overflow-y-auto px-3 py-6">
      <Link
        href="/portada"
        className="mb-2 flex items-center gap-2 px-3 py-1.5 text-[13px] font-medium text-muted transition-colors hover:text-ink"
      >
        ← Volver a la portada
      </Link>

      <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
        Módulos de RR.HH.
      </p>

      {DIMENSIONES.map((d) => {
        const activa = pathname === `/dimension/${d.slug}`;
        return (
          <Link
            key={d.slug}
            href={`/dimension/${d.slug}`}
            className={`group flex items-center gap-3 rounded-xl border px-3 py-2.5 transition-all ${
              activa
                ? "border-emerald-500 bg-navy-800"
                : "border-transparent bg-navy-900 hover:border-white/10 hover:bg-navy-800"
            }`}
          >
            <span
              className={`flex h-7 w-7 flex-none items-center justify-center rounded-full text-[12px] font-bold transition-colors ${
                activa
                  ? "bg-emerald-500 text-navy-900"
                  : "bg-white/10 text-ondark group-hover:bg-emerald-500 group-hover:text-navy-900"
              }`}
            >
              {d.numero}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] font-semibold leading-tight text-ondark">
                {d.nombre}
              </span>
              <span className="mt-0.5 block text-[11px] text-ondark-soft">
                {d.nModulos} módulo{d.nModulos === 1 ? "" : "s"}
              </span>
            </span>
            <span className="flex-none text-[13px] text-ondark-soft/40 transition-colors group-hover:text-ondark-soft">
              ›
            </span>
          </Link>
        );
      })}
    </aside>
  );
}
