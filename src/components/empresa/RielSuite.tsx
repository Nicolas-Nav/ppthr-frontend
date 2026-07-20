"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { RIEL } from "@/lib/suite";

// Riel derecho: accesos rápidos agrupados. Los que tienen href están activos
// (MVP); el resto en gris (vista previa).
export function RielSuite() {
  const pathname = usePathname();

  return (
    <aside className="w-64 flex-none overflow-y-auto px-4 py-6">
      <div className="space-y-5 rounded-2xl border border-line bg-white p-4">
        {RIEL.map((grupo) => (
          <div key={grupo.titulo}>
            <p className="mb-2 px-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
              {grupo.titulo}
            </p>
            <div className="space-y-0.5">
              {grupo.items.map((item) => {
                if (!item.href)
                  return (
                    <div
                      key={item.nombre}
                      className="flex items-center justify-between rounded-lg px-3 py-2 text-[13.5px] text-muted/60"
                      title="En preparación"
                    >
                      <span>{item.nombre}</span>
                      <span className="text-[9px] font-semibold uppercase tracking-wide text-muted/50">
                        Pronto
                      </span>
                    </div>
                  );
                const activo = pathname === item.href;
                return (
                  <Link
                    key={item.nombre}
                    href={item.href}
                    className={`flex items-center justify-between rounded-lg px-3 py-2 text-[13.5px] font-medium transition-colors ${
                      activo
                        ? "bg-navy-900 text-ondark"
                        : "text-ink hover:bg-paper-2"
                    }`}
                  >
                    <span>{item.nombre}</span>
                    <span className="text-[11px] text-muted">›</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </aside>
  );
}
