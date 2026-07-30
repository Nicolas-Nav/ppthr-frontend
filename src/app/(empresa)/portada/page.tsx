"use client";

import Link from "next/link";
import { useState } from "react";
import { DIMENSIONES } from "@/lib/suite";
import { IconoSuite } from "@/components/empresa/IconoSuite";
import RegistrarUso from "@/components/suite/RegistrarUso";
import { sesionActiva } from "@/lib/auth";

const ACCESOS = [
  {
    href: "/mi-diagnostico",
    icono: "diagnostico",
    nombre: "Diagnóstico de Madurez",
    desc: "Tu nivel y brechas por dimensión",
  },
  {
    href: "/marco",
    icono: "marco",
    nombre: "Marco Estratégico",
    desc: "Misión, visión, FODA y objetivos",
  },
  {
    href: "/mis-informes",
    icono: "informes",
    nombre: "Mis Informes",
    desc: "Ejecutivo, Hoja de Ruta y Gantt",
  },
];

export default function PortadaPage() {
  const [primerNombre] = useState(() => {
    if (typeof window === "undefined") return "";
    const sesion = sesionActiva();
    return sesion?.nombre?.split(" ")[0] ?? "";
  });

  return (
    <div className="mx-auto max-w-6xl space-y-10">
      <RegistrarUso modulo="portada" />

      {/* Hero */}
      <section className="dg-fade-up relative overflow-hidden rounded-3xl bg-gradient-to-br from-navy-900 to-navy-800 p-8 text-ondark sm:p-12">
        {/* Glow derecha */}
        <div
          aria-hidden
          className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full"
          style={{
            background:
              "radial-gradient(circle, rgba(34,185,138,0.20), transparent 68%)",
          }}
        />
        {/* Glow izquierda */}
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-20 -left-16 h-64 w-64 rounded-full"
          style={{
            background:
              "radial-gradient(circle, rgba(34,185,138,0.10), transparent 70%)",
          }}
        />

        <div className="relative">
          {primerNombre && (
            <p className="mb-1.5 text-[13px] font-medium text-emerald-300/90">
              Hola, {primerNombre}
            </p>
          )}
          <h1 className="font-display text-3xl font-bold tracking-tight sm:text-[2.4rem]">
            Tu Suite de Gestión
            <br className="hidden sm:block" /> de Personas
          </h1>
          <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-ondark-soft">
            Ya tienes acceso a tu Diagnóstico, Marco Estratégico e Informes.
            Las 8 dimensiones se irán habilitando por etapas.
          </p>

          <div className="mt-8 grid gap-3 sm:grid-cols-3">
            {ACCESOS.map((a) => (
              <Link
                key={a.href}
                href={a.href}
                className="group flex items-center gap-3.5 rounded-2xl border border-white/10 bg-white/[0.06] p-4 transition-all hover:border-emerald-400/50 hover:bg-white/10"
              >
                <span className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300 transition-colors group-hover:bg-emerald-500/30">
                  <IconoSuite nombre={a.icono} className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[14px] font-semibold leading-tight text-ondark">
                    {a.nombre}
                  </span>
                  <span className="mt-0.5 block text-[12px] leading-snug text-ondark-soft">
                    {a.desc}
                  </span>
                </span>
                <svg
                  className="h-4 w-4 flex-none text-white/25 transition-all group-hover:translate-x-0.5 group-hover:text-emerald-400"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden
                >
                  <path d="M5 12h14M12 5l7 7-7 7" />
                </svg>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Dimensiones */}
      <section>
        <div className="mb-5">
          <h2 className="font-display text-xl font-bold tracking-tight text-ink">
            Las 8 dimensiones
          </h2>
          <p className="mt-0.5 text-[13px] text-muted">
            El mapa completo de tu gestión de personas, habilitándose por
            etapas.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {DIMENSIONES.map((d) => (
            <Link
              key={d.slug}
              href={`/dimension/${d.slug}`}
              className="group relative flex flex-col overflow-hidden rounded-2xl border border-line bg-white p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-[0_12px_28px_rgba(15,145,104,0.09)]"
            >
              {/* Número watermark */}
              <span className="pointer-events-none absolute -right-1 -top-2 select-none font-display text-[72px] font-black leading-none text-paper-2">
                {String(d.numero).padStart(2, "0")}
              </span>

              <div className="relative">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 transition-colors group-hover:bg-emerald-600 group-hover:text-white">
                  <IconoSuite nombre={d.icono} className="h-[22px] w-[22px]" />
                </span>

                <p className="mt-4 font-display text-[14px] font-semibold leading-tight text-ink">
                  {d.nombre}
                </p>
                <p className="mt-1 text-[12px] text-muted">
                  {d.modulos.length} módulo
                  {d.modulos.length === 1 ? "" : "s"}
                </p>

                <div className="mt-4 flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 flex-none rounded-full bg-amber-400" />
                  <span className="text-[11px] font-semibold text-amber-700">
                    Próximamente
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
