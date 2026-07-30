import Link from "next/link";
import { dimensionPorSlug } from "@/lib/suite";
import RegistrarUso from "@/components/suite/RegistrarUso";
import { IconoSuite } from "@/components/empresa/IconoSuite";

export default async function DimensionPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const d = dimensionPorSlug(slug);

  if (!d)
    return (
      <div className="px-4">
        <Link
          href="/portada"
          className="inline-block rounded-xl border border-line bg-white px-3.5 py-2 text-[13px] font-semibold text-ink transition-colors hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700"
        >
          Portada
        </Link>
        <p className="mt-6 text-sm text-rose-600">Dimensión no encontrada.</p>
      </div>
    );

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4">
      <RegistrarUso modulo="dimension" />

      {/* Navegación */}
      <Link
        href="/portada"
        className="inline-block rounded-xl border border-line bg-white px-3.5 py-2 text-[13px] font-semibold text-ink transition-colors hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700"
      >
        Portada
      </Link>

      {/* Header */}
      <header className="dg-fade-up rounded-2xl border border-line bg-white p-6">
        <div className="flex items-center gap-4">
          <span className="flex h-12 w-12 flex-none items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
            <IconoSuite nombre={d.icono} className="h-6 w-6" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
                {d.nombre}
              </h1>
              <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700">
                Próximamente
              </span>
            </div>
            <p className="mt-1 text-[14px] text-muted">
              {d.modulos.length} módulo{d.modulos.length === 1 ? "" : "s"} · Se
              habilitarán en próximas etapas de la Suite.
            </p>
          </div>
        </div>
      </header>

      {/* Módulos */}
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {d.modulos.map((m) => (
          <div
            key={m.nombre}
            className="flex items-center gap-3 rounded-2xl border border-dashed border-line bg-white p-4"
          >
            <span className="h-1.5 w-1.5 flex-none rounded-full bg-amber-400" />
            <span className="font-display text-[14px] font-semibold text-ink">
              {m.nombre}
            </span>
            <span className="ml-auto flex-none rounded bg-paper-2 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-muted">
              Pronto
            </span>
          </div>
        ))}
      </section>
    </div>
  );
}
