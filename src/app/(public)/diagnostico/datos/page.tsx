import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { RadarDiagnostico } from "@/components/brand/RadarDiagnostico";
import { FormularioEmpresa } from "@/components/diagnostico/FormularioEmpresa";

export default function DatosEmpresaPage() {
  return (
    <main className="flex-1 lg:grid lg:grid-cols-[minmax(0,420px)_1fr]">
      {/* Panel de marca / contexto */}
      <aside className="relative overflow-hidden bg-navy-900 text-ondark lg:sticky lg:top-0 lg:h-screen">
        <div
          aria-hidden
          className="pointer-events-none absolute -left-24 bottom-10 h-[28rem] w-[28rem] rounded-full"
          style={{
            background:
              "radial-gradient(circle, rgba(34,185,138,0.18), transparent 66%)",
          }}
        />
        <div className="relative flex h-full flex-col justify-between px-8 py-10 sm:px-12 lg:py-16">
          <Link href="/diagnostico" aria-label="Volver a la presentación">
            <Logo variant="light" height={40} />
          </Link>

          <div className="py-14 lg:py-0">
            <h1 className="font-display text-3xl font-bold leading-[1.1] tracking-tight sm:text-4xl">
              Cuéntanos sobre tu empresa
            </h1>
            <p className="mt-6 max-w-sm text-[17px] leading-relaxed text-ondark-soft">
              El diagnóstico y el plan de acción se adaptan a tu tamaño e
              industria. Lo que es crítico para una empresa grande puede no
              aplicar a una pyme. El cumplimiento legal, en cambio, es exigible
              para todas.
            </p>

            <RadarDiagnostico
              tone="dark"
              className="mx-auto mt-12 w-full max-w-[260px]"
            />
          </div>

          <p className="max-w-xs text-[15px] leading-relaxed text-ondark-soft">
            Tus datos quedan guardados y podrás retomar el diagnóstico cuando
            quieras, incluso al día siguiente.
          </p>
        </div>
      </aside>

      {/* Formulario */}
      <section className="bg-paper px-6 py-14 sm:px-10 lg:px-20 lg:py-20">
        <div className="mx-auto max-w-2xl">
          <FormularioEmpresa />
        </div>
      </section>
    </main>
  );
}
