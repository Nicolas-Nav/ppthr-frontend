"use client";

import Link from "next/link";
import { useState } from "react";
import { DIMENSIONES, tonoNavy } from "@/lib/suite";
import { IconoSuite } from "@/components/empresa/IconoSuite";

// Panel izquierdo: las 8 dimensiones como acordeón, en una escala tonal navy de
// mayor (arriba, más oscuro) a menor (abajo, más claro). Cada una lleva su
// ícono; al abrir se despliegan sus módulos. En el MVP los módulos son
// referencia (aún no funcionales).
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
    <aside className="w-72 flex-none space-y-2 overflow-y-auto border-r border-line px-4 py-6">
      <Link
        href="/portada"
        className="mb-3 inline-flex items-center gap-2 rounded-xl border border-white/15 px-3.5 py-2 text-[12px] font-semibold text-ondark-soft transition-colors hover:border-white/30 hover:bg-white/5 hover:text-ondark"
      >
        <svg
          className="h-3.5 w-3.5"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
          <polyline points="9 22 9 12 15 12 15 22" />
        </svg>
        Portada
      </Link>

      <p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
        Dimensiones
      </p>

      {DIMENSIONES.map((d, i) => {
        const abierta = abiertas.has(d.slug);
        return (
          <div
            key={d.slug}
            style={{ backgroundColor: tonoNavy(i, DIMENSIONES.length) }}
            className={`overflow-hidden rounded-2xl text-ondark shadow-[0_4px_14px_rgba(12,26,51,0.14)] ring-1 transition-shadow ${
              abierta
                ? "shadow-[0_10px_28px_rgba(12,26,51,0.22)] ring-emerald-400/60"
                : "ring-white/5"
            }`}
          >
            <button
              type="button"
              onClick={() => toggle(d.slug)}
              className="flex w-full items-center gap-3 px-3.5 py-3 text-left"
            >
              <span
                className={`flex h-10 w-10 flex-none items-center justify-center rounded-xl ${
                  abierta
                    ? "bg-emerald-500/25 text-emerald-300"
                    : "bg-white/10 text-white"
                }`}
              >
                <IconoSuite nombre={d.icono} className="h-[22px] w-[22px]" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[13.5px] font-semibold leading-tight text-ondark">
                  {d.nombre}
                </span>
                <span className="mt-0.5 block text-[11px] text-white/60">
                  {d.modulos.length} módulo{d.modulos.length === 1 ? "" : "s"}
                </span>
              </span>
              <svg
                className={`h-4 w-4 flex-none transition-transform ${
                  abierta ? "rotate-180 text-emerald-300" : "text-white/60"
                }`}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden
              >
                <path d="m6 9 6 6 6-6" />
              </svg>
            </button>

            {abierta && (
              <div className="space-y-0.5 border-t border-white/10 px-2 pb-2 pt-1.5">
                {d.modulos.map((m) => (
                  <div
                    key={m.nombre}
                    className="flex items-center gap-2.5 rounded-lg px-2.5 py-1.5"
                  >
                    <span
                      className={`h-1.5 w-1.5 flex-none rounded-full ${
                        m.disponible ? "bg-emerald-400" : "bg-white/30"
                      }`}
                    />
                    <span className="min-w-0 flex-1 text-[12.5px] leading-tight text-white/85">
                      {m.nombre}
                    </span>
                    {!m.disponible && (
                      <span className="flex-none rounded bg-white/10 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-white/55">
                        Pronto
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
