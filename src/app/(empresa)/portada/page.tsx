import Link from "next/link";
import { DIMENSIONES } from "@/lib/suite";
import RegistrarUso from "@/components/suite/RegistrarUso";

export default function PortadaPage() {
  return (
    <div className="px-4">
      <RegistrarUso modulo="portada" />
      <header className="dg-fade-up">
        <p className="dg-eyebrow text-emerald-600">Suite RR.HH.</p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink">
          Bienvenido a tu Suite
        </h1>
        <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-copy">
          Tu plataforma de gestión de personas. Hoy está disponible el{" "}
          <strong>Marco Estratégico</strong>, junto con tu{" "}
          <strong>Diagnóstico</strong> e <strong>Informes</strong> (panel derecho).
          Las 8 dimensiones de abajo se irán habilitando por etapas.
        </p>
      </header>

      <section className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {DIMENSIONES.map((d) => (
          <Link
            key={d.slug}
            href={`/dimension/${d.slug}`}
            className="group rounded-2xl border border-line bg-white p-4 transition-colors hover:border-emerald-300"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 flex-none items-center justify-center rounded-full bg-navy-900 text-[13px] font-bold text-ondark">
                {d.numero}
              </span>
              <span className="font-display text-[15px] font-semibold text-ink">
                {d.nombre}
              </span>
            </div>
            <p className="mt-2 flex items-center justify-between text-[12.5px] text-muted">
              <span>{d.modulos.length} módulo{d.modulos.length === 1 ? "" : "s"}</span>
              <span className="rounded bg-paper-2 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-muted">
                Vista previa
              </span>
            </p>
          </Link>
        ))}
      </section>
    </div>
  );
}
