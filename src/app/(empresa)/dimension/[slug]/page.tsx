import Link from "next/link";
import { dimensionPorSlug } from "@/lib/suite";
import RegistrarUso from "@/components/suite/RegistrarUso";

// En Next 16 params es una Promise.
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
        <Link href="/portada" className="text-[13px] text-emerald-700 hover:underline">
          ← Volver a la portada
        </Link>
        <p className="mt-6 text-sm text-rose-600">Dimensión no encontrada.</p>
      </div>
    );

  return (
    <div className="px-4">
      <RegistrarUso modulo="dimension" />
      <p className="text-[12.5px] text-muted">
        <Link href="/portada" className="hover:underline">
          Portada
        </Link>{" "}
        › {d.nombre}
      </p>

      <header className="mt-3 dg-fade-up">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-navy-900 text-sm font-bold text-ondark">
            {d.numero}
          </span>
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
            {d.nombre}
          </h1>
          <span className="rounded-full bg-paper-2 px-2.5 py-1 text-[11px] font-semibold text-muted">
            Vista previa
          </span>
        </div>
        <p className="mt-2 text-[14px] text-copy">
          {d.modulos.length} módulo{d.modulos.length === 1 ? "" : "s"} en esta
          dimensión. Se habilitarán en próximas etapas de la Suite.
        </p>
      </header>

      <section className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {d.modulos.map((m) => (
          <div
            key={m.nombre}
            className={`rounded-2xl border bg-white p-4 ${
              m.disponible ? "border-line" : "border-dashed border-line"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2">
                <span
                  className={`h-2 w-2 flex-none rounded-full ${
                    m.disponible ? "bg-emerald-500" : "border border-muted/40"
                  }`}
                />
                <span className="font-display text-[14.5px] font-semibold text-ink">
                  {m.nombre}
                </span>
              </span>
              {!m.disponible && (
                <span className="flex-none rounded bg-paper-2 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-muted">
                  Pronto
                </span>
              )}
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
