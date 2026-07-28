import Link from "next/link";
import { DIMENSIONES } from "@/lib/suite";
import { IconoSuite } from "@/components/empresa/IconoSuite";
import RegistrarUso from "@/components/suite/RegistrarUso";

// Módulos ya disponibles hoy (accesos rápidos del hero).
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
  return (
    <div className="mx-auto max-w-6xl">
      <RegistrarUso modulo="portada" />

      {/* Hero */}
      <section className="dg-fade-up relative overflow-hidden rounded-3xl bg-gradient-to-br from-navy-900 to-navy-800 p-8 text-ondark sm:p-10">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full"
          style={{
            background:
              "radial-gradient(circle, rgba(34,185,138,0.20), transparent 70%)",
          }}
        />
        <div className="relative">
          <p className="dg-eyebrow text-emerald-300">Suite RR.HH.</p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-[2.4rem]">
            Bienvenido a tu Suite
          </h1>
          <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-ondark-soft">
            Tu plataforma de gestión de personas. Hoy ya están disponibles tu{" "}
            <strong className="text-ondark">Marco Estratégico</strong>, tu{" "}
            <strong className="text-ondark">Diagnóstico</strong> y tus{" "}
            <strong className="text-ondark">Informes</strong>. Las 8 dimensiones
            de abajo se irán habilitando por etapas.
          </p>

          <div className="mt-7 grid gap-3 sm:grid-cols-3">
            {ACCESOS.map((a) => (
              <Link
                key={a.href}
                href={a.href}
                className="group flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.05] p-4 transition-colors hover:border-emerald-400/40 hover:bg-white/[0.08]"
              >
                <span className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
                  <IconoSuite nombre={a.icono} className="h-[22px] w-[22px]" />
                </span>
                <span className="min-w-0">
                  <span className="block text-[14px] font-semibold text-ondark">
                    {a.nombre}
                  </span>
                  <span className="mt-0.5 block text-[12px] leading-snug text-ondark-soft">
                    {a.desc}
                  </span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Dimensiones */}
      <section className="mt-10">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="font-display text-xl font-bold tracking-tight text-ink">
              Las 8 dimensiones
            </h2>
            <p className="mt-0.5 text-[13px] text-muted">
              El mapa completo de tu gestión de personas. Se habilitan por
              etapas.
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {DIMENSIONES.map((d) => (
            <Link
              key={d.slug}
              href={`/dimension/${d.slug}`}
              className="group flex flex-col rounded-2xl border border-line bg-white p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-[0_14px_34px_rgba(15,145,104,0.12)]"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-11 w-11 flex-none items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-700 transition-colors group-hover:bg-emerald-600 group-hover:text-white">
                  <IconoSuite nombre={d.icono} className="h-6 w-6" />
                </span>
                <span className="text-[11px] font-bold tabular-nums text-muted/70">
                  0{d.numero}
                </span>
              </div>
              <p className="mt-3.5 font-display text-[15px] font-semibold leading-tight text-ink">
                {d.nombre}
              </p>
              <p className="mt-auto flex items-center justify-between pt-3 text-[12px] text-muted">
                <span>
                  {d.modulos.length} módulo{d.modulos.length === 1 ? "" : "s"}
                </span>
                <span className="rounded bg-paper-2 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-muted">
                  Vista previa
                </span>
              </p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
