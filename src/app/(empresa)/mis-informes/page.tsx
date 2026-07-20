import Link from "next/link";

export default function MisInformesPage() {
  return (
    <div className="px-4">
      <p className="text-[12.5px] text-muted">
        <Link href="/portada" className="hover:underline">
          Portada
        </Link>{" "}
        › Mis Informes
      </p>
      <header className="mt-3 dg-fade-up">
        <p className="dg-eyebrow text-emerald-600">Estrategia</p>
        <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-ink">
          Mis Informes
        </h1>
        <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-copy">
          Tu Informe Ejecutivo, Hoja de Ruta y Carta Gantt aparecerán aquí una vez
          que se conecten a tu cuenta. Por ahora se entregan por correo y desde el
          panel de administración.
        </p>
      </header>
    </div>
  );
}
