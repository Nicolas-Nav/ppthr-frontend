import { DimensionIcon } from "@/components/brand/DimensionIcon";
import { dimensiones } from "@/lib/dimensiones";

export function DimensionesGrid() {
  return (
    <div className="mt-10 grid gap-4 sm:grid-cols-2">
      {dimensiones.map((d, i) => (
        <article
          key={d.slug}
          className="dg-eval-card group relative rounded-2xl border border-line bg-white p-6 transition duration-200 hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-[0_14px_34px_rgba(12,26,51,0.08)]"
        >
          <div className="relative z-10">
            <div className="flex items-center justify-between">
              <span className="font-display text-2xl font-bold tabular-nums text-emerald-600">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="text-navy-700/35 transition-colors duration-200 group-hover:text-emerald-500">
                <DimensionIcon slug={d.slug} className="h-7 w-7" />
              </span>
            </div>
            <h3 className="mt-5 font-display text-lg font-semibold text-ink">
              {d.nombre}
            </h3>
            <p className="mt-2 text-[15px] leading-relaxed text-copy">
              {d.descripcion}
            </p>
          </div>
        </article>
      ))}
    </div>
  );
}
