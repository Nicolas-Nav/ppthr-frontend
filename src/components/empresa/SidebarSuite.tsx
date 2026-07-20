"use client";

import Link from "next/link";
import { useState } from "react";
import { DIMENSIONES } from "@/lib/suite";

// Panel izquierdo tipo acordeón (como el menú de la encuesta): cada dimensión
// es una tarjeta; al pincharla se despliegan sus módulos debajo. En el MVP
// ningún módulo de estas dimensiones es funcional todavía.
export function SidebarSuite() {
  const [abiertas, setAbiertas] = useState<Set<string>>(
    () => new Set([DIMENSIONES[0].slug]),
  );

  const toggle = (slug: string) =>
    setAbiertas((prev) => {
      const n = new Set(prev);
      if (n.has(slug)) n.delete(slug);
      else n.add(slug);
      return n;
    });

  return (
    <aside className="w-72 flex-none space-y-2.5 overflow-y-auto px-4 py-6">
      <Link
        href="/portada"
        className="mb-1 flex items-center gap-2 px-2 py-1.5 text-[13px] font-medium text-muted transition-colors hover:text-ink"
      >
        ← Volver a la portada
      </Link>

      {DIMENSIONES.map((d) => {
        const abierta = abiertas.has(d.slug);
        return (
          <div
            key={d.slug}
            className={`overflow-hidden rounded-2xl border bg-white transition-colors ${
              abierta ? "border-emerald-400 shadow-sm" : "border-line"
            }`}
          >
            <button
              type="button"
              onClick={() => toggle(d.slug)}
              className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-paper-2/50"
            >
              <span className="flex h-8 w-8 flex-none items-center justify-center rounded-full bg-emerald-600 text-[13px] font-bold text-white">
                {d.numero}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[13.5px] font-semibold leading-tight text-ink">
                  {d.nombre}
                </span>
                <span className="mt-0.5 block text-[11px] text-muted">
                  {d.modulos.length} módulo{d.modulos.length === 1 ? "" : "s"}
                </span>
              </span>
              <span
                className={`flex-none text-[10px] text-muted transition-transform ${abierta ? "rotate-180" : ""}`}
              >
                ▲
              </span>
            </button>

            {abierta && (
              <div className="space-y-0.5 border-t border-line px-2 py-2">
                {d.modulos.map((m) => (
                  <div
                    key={m.nombre}
                    className="flex items-center gap-2.5 rounded-lg px-3 py-2"
                  >
                    {m.disponible ? (
                      <span className="h-2 w-2 flex-none rounded-full bg-emerald-500" />
                    ) : (
                      <span className="h-2 w-2 flex-none rounded-full border border-muted/40" />
                    )}
                    <span
                      className={`min-w-0 flex-1 text-[13px] leading-tight ${
                        m.disponible ? "text-ink" : "text-copy"
                      }`}
                    >
                      {m.nombre}
                    </span>
                    {!m.disponible && (
                      <span className="flex-none rounded bg-paper-2 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-muted">
                        Próximamente
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </aside>
  );
}
