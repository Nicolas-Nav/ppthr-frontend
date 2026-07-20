"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { DIMENSIONES } from "@/lib/suite";

// Panel izquierdo: las 8 dimensiones como tarjetas numeradas (navy). Al pinchar
// una se navega a su página, que muestra sus módulos. Todas en vista previa.
export function SidebarSuite() {
  const pathname = usePathname();

  return (
    <aside className="w-64 flex-none space-y-2.5 overflow-y-auto px-4 py-6">
      <Link
        href="/portada"
        className="mb-2 flex items-center gap-2 rounded-xl border border-line bg-white px-4 py-3 text-sm font-semibold text-ink transition-colors hover:bg-paper-2"
      >
        ← Volver atrás
      </Link>

      {DIMENSIONES.map((d) => {
        const activa = pathname === `/dimension/${d.slug}`;
        return (
          <Link
            key={d.slug}
            href={`/dimension/${d.slug}`}
            className={`flex items-center gap-3 rounded-xl px-4 py-3 transition-colors ${
              activa
                ? "bg-navy-800 ring-2 ring-emerald-500"
                : "bg-navy-900 hover:bg-navy-800"
            }`}
          >
            <span className="flex h-7 w-7 flex-none items-center justify-center rounded-full bg-emerald-500 text-[13px] font-bold text-navy-900">
              {d.numero}
            </span>
            <span className="min-w-0">
              <span className="block text-[13.5px] font-semibold leading-tight text-ondark">
                {d.nombre}
              </span>
              <span className="block text-[11.5px] text-ondark-soft">
                {d.nModulos} módulo{d.nModulos === 1 ? "" : "s"}
              </span>
            </span>
          </Link>
        );
      })}
    </aside>
  );
}
