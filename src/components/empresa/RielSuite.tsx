"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { RIEL } from "@/lib/suite";
import { IconoSuite } from "@/components/empresa/IconoSuite";

// Riel derecho: accesos rápidos agrupados, cada uno con su ícono. Los que
// tienen href están activos (MVP); el resto en gris con "Pronto".
export function RielSuite() {
  const pathname = usePathname();

  return (
    <aside className="w-64 flex-none overflow-y-auto border-l border-line px-4 py-6">
      <p className="mb-3 px-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
        Accesos
      </p>
      <div className="space-y-5">
        {RIEL.map((grupo) => (
          <div key={grupo.titulo}>
            <p className="mb-1.5 px-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted/80">
              {grupo.titulo}
            </p>
            <div className="space-y-0.5">
              {grupo.items.map((item) => {
                if (!item.href)
                  return (
                    <div
                      key={item.nombre}
                      className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] text-muted/70"
                      title="En preparación"
                    >
                      <span className="flex h-8 w-8 flex-none items-center justify-center rounded-lg bg-paper-2 text-muted/60">
                        <IconoSuite
                          nombre={item.icono}
                          className="h-[18px] w-[18px]"
                        />
                      </span>
                      <span className="min-w-0 flex-1 leading-tight">
                        {item.nombre}
                      </span>
                      <span className="flex-none rounded bg-paper-2 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-muted/60">
                        Pronto
                      </span>
                    </div>
                  );
                const activo = pathname === item.href;
                return (
                  <Link
                    key={item.nombre}
                    href={item.href}
                    className={`group flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] font-medium transition-colors ${
                      activo
                        ? "bg-navy-900 text-ondark shadow-sm"
                        : "text-ink hover:bg-white"
                    }`}
                  >
                    <span
                      className={`flex h-8 w-8 flex-none items-center justify-center rounded-lg ${
                        activo
                          ? "bg-emerald-500/20 text-emerald-300"
                          : "bg-emerald-500/10 text-emerald-700 group-hover:bg-emerald-500/20"
                      }`}
                    >
                      <IconoSuite
                        nombre={item.icono}
                        className="h-[18px] w-[18px]"
                      />
                    </span>
                    <span className="min-w-0 flex-1 leading-tight">
                      {item.nombre}
                    </span>
                    <span
                      className={`text-[13px] ${activo ? "text-emerald-300" : "text-muted opacity-0 transition-opacity group-hover:opacity-100"}`}
                    >
                      ›
                    </span>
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
