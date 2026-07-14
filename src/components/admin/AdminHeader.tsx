export function AdminHeader({
  eyebrow = "Panel · Administración",
  titulo,
  descripcion,
}: {
  eyebrow?: string;
  titulo: string;
  descripcion?: string;
}) {
  return (
    <header className="dg-fade-up">
      <p className="dg-eyebrow text-emerald-600">{eyebrow}</p>
      <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink">
        {titulo}
      </h1>
      {descripcion && (
        <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-copy">
          {descripcion}
        </p>
      )}
    </header>
  );
}
