import Link from "next/link";

export default function MiDiagnosticoPage() {
  return (
    <div className="px-4">
      <p className="text-[12.5px] text-muted">
        <Link href="/portada" className="hover:underline">
          Portada
        </Link>{" "}
        › Diagnóstico de Madurez
      </p>
      <header className="mt-3 dg-fade-up">
        <p className="dg-eyebrow text-emerald-600">Estrategia</p>
        <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-ink">
          Diagnóstico de Madurez
        </h1>
        <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-copy">
          Aquí verás el resultado de tu diagnóstico y podrás acceder a tus
          informes. Estamos conectando tu diagnóstico a tu cuenta; por ahora lo
          recibes por correo al completarlo.
        </p>
      </header>
    </div>
  );
}
