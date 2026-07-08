import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import {
  FECHA_POLITICA,
  legalFooter,
  seccionesPolitica,
} from "@/lib/privacidad";

export const metadata: Metadata = {
  title: "Política de Privacidad — PPT HR Solutions",
  description:
    "Cómo PPT HR Solutions trata y protege tus datos personales en el Diagnóstico de Madurez de RR.HH.",
};

/** Convierte el correo de contacto en enlace dentro de un texto. */
function conCorreo(texto: string) {
  const correo = "contacto@ppthr.cl";
  const partes = texto.split(correo);
  if (partes.length === 1) return texto;
  return partes.flatMap((parte, i) =>
    i < partes.length - 1
      ? [
          parte,
          <a
            key={i}
            href={`mailto:${correo}`}
            className="font-medium text-emerald-700 underline underline-offset-2"
          >
            {correo}
          </a>,
        ]
      : [parte],
  );
}

export default function PrivacidadPage() {
  return (
    <main className="flex-1 bg-paper">
      <div className="border-b border-line">
        <div className="dg-shell flex items-center justify-between py-5">
          <Link href="/diagnostico" aria-label="Ir al inicio del diagnóstico">
            <Logo variant="dark" height={46} />
          </Link>
          <Link
            href="/diagnostico/datos"
            className="inline-flex items-center gap-2 text-[13px] font-medium text-muted transition-colors hover:text-ink"
          >
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
            >
              <path d="M19 12H5M11 18l-6-6 6-6" />
            </svg>
            Volver al formulario
          </Link>
        </div>
      </div>

      <article className="dg-shell py-16 lg:py-20">
        <div className="mx-auto max-w-3xl">
          <p className="text-sm font-medium text-emerald-700">
            PPT HR Solutions SpA
          </p>
          <h1 className="mt-3 font-display text-3xl font-bold leading-tight tracking-tight text-ink sm:text-4xl">
            Política de Privacidad y Tratamiento de Datos Personales
          </h1>
          <p className="mt-4 text-lg leading-relaxed text-copy">
            Diagnóstico de Madurez de RR.HH. Así cuidamos los datos que nos
            entregas.
          </p>
          <p className="mt-3 text-sm text-muted">
            Última actualización: {FECHA_POLITICA}
          </p>

          <div className="mt-14 space-y-12">
            {seccionesPolitica.map((s) => (
              <section key={s.n}>
                <h2 className="flex items-baseline gap-3 font-display text-xl font-semibold text-ink">
                  <span className="font-bold tabular-nums text-emerald-600">
                    {String(s.n).padStart(2, "0")}
                  </span>
                  {s.titulo}
                </h2>

                <div className="mt-4 space-y-4 border-l-2 border-line pl-5">
                  {s.parrafos?.map((p, i) => (
                    <p key={i} className="text-[15px] leading-relaxed text-copy">
                      {conCorreo(p)}
                    </p>
                  ))}

                  {s.items && (
                    <ul className="space-y-3">
                      {s.items.map((it, i) => (
                        <li
                          key={i}
                          className="flex gap-3 text-[15px] leading-relaxed text-copy"
                        >
                          <span
                            aria-hidden
                            className="mt-2 h-1.5 w-1.5 flex-none rounded-full bg-emerald-500"
                          />
                          <span>{it}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {s.cierre && (
                    <p className="text-[15px] leading-relaxed text-copy">
                      {conCorreo(s.cierre)}
                    </p>
                  )}
                </div>
              </section>
            ))}
          </div>

          <p className="mt-16 border-t border-line pt-6 text-sm text-muted">
            {legalFooter}
          </p>
        </div>
      </article>
    </main>
  );
}
