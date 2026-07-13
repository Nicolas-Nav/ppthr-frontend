import {
  columnaDeTamano,
  columnasMatriz,
  dotacion,
  funciones,
  funcionesIntro,
  guiaFuente,
  guiaIntro,
  matriz,
  nivelInfo,
  type Nivel,
} from "@/lib/guia";

const chipNivel: Record<Nivel, string> = {
  L: "bg-navy-900 text-white",
  E: "bg-emerald-500 text-white",
  R: "bg-amber-400 text-amber-900",
  O: "bg-paper-2 text-muted",
};

const ordenLeyenda: Nivel[] = ["L", "E", "R", "O"];

function Seccion({
  n,
  titulo,
  children,
}: {
  n: number;
  titulo: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <div className="flex items-center gap-3">
        <span className="flex h-8 w-8 flex-none items-center justify-center rounded-lg bg-emerald-500/10 font-display text-[15px] font-bold text-emerald-700">
          {n}
        </span>
        <h2 className="font-display text-xl font-bold tracking-tight text-ink">
          {titulo}
        </h2>
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function GuiaTamano({
  empresa,
  tamano,
}: {
  empresa: string | null;
  tamano: string | null;
}) {
  const col = columnaDeTamano(tamano); // 0–3 o -1
  const miTier = tamano
    ? { Microempresa: "Micro", Pequeña: "Pequeña", Mediana: "Mediana", Grande: "Grande" }[
        tamano
      ]
    : null;

  return (
    <div className="space-y-10">
      {/* Hero */}
      <section className="dg-fade-up relative overflow-hidden rounded-3xl bg-gradient-to-br from-navy-900 via-navy-800 to-emerald-800 p-8 text-ondark lg:p-10">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full"
          style={{
            background:
              "radial-gradient(circle, rgba(34,185,138,0.28), transparent 70%)",
          }}
        />
        <div className="relative">
          <div className="flex items-center gap-2.5">
            <span className="h-px w-8 bg-emerald-300" />
            <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-emerald-200">
              Buenas prácticas de RR.HH.
            </p>
          </div>
          <h1 className="mt-4 max-w-2xl font-display text-3xl font-bold leading-[1.1] tracking-tight sm:text-4xl">
            Guía por tamaño de empresa
          </h1>
          <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-ondark-soft">
            {guiaIntro}
          </p>
          <p className="mt-3 max-w-2xl text-[12.5px] leading-relaxed text-ondark-soft/80">
            {guiaFuente}
          </p>
          {empresa && miTier && (
            <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-1.5 text-[13px] font-semibold">
              <span className="h-2 w-2 rounded-full bg-emerald-300" />
              Tu empresa: {empresa} · {miTier}
            </div>
          )}
        </div>
      </section>

      {/* 1 · Dotación */}
      <Seccion n={1} titulo="Dotación de RR.HH. recomendada">
        <div className="overflow-hidden rounded-2xl border border-line">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] border-collapse text-left">
              <thead>
                <tr className="bg-navy-900 text-ondark">
                  <th className="px-4 py-3 text-[12px] font-semibold uppercase tracking-wide">
                    Tamaño
                  </th>
                  <th className="px-4 py-3 text-[12px] font-semibold uppercase tracking-wide">
                    Dotación de RR.HH.
                  </th>
                  <th className="px-4 py-3 text-[12px] font-semibold uppercase tracking-wide">
                    Modelo realista
                  </th>
                </tr>
              </thead>
              <tbody>
                {dotacion.map((fila) => {
                  const esMia = !!miTier && fila.tamano.startsWith(miTier);
                  return (
                    <tr
                      key={fila.tamano}
                      className={`border-t border-line ${
                        esMia ? "bg-emerald-50/70" : "bg-white"
                      }`}
                    >
                      <td className="px-4 py-3 align-top text-[13px] font-bold text-ink">
                        <span className="flex items-center gap-2">
                          {fila.tamano}
                          {esMia && (
                            <span className="rounded-full bg-emerald-500 px-2 py-0.5 text-[10px] font-bold text-white">
                              Tú
                            </span>
                          )}
                        </span>
                      </td>
                      <td className="px-4 py-3 align-top text-[13px] font-medium text-copy">
                        {fila.dotacion}
                      </td>
                      <td className="px-4 py-3 align-top text-[13px] leading-relaxed text-copy">
                        {fila.modelo}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </Seccion>

      {/* 2 · Matriz por área (signature) */}
      <Seccion n={2} titulo="Qué se espera de cada área según tu tamaño">
        <div className="overflow-hidden rounded-2xl border border-line">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left">
              <thead>
                <tr className="bg-navy-900 text-ondark">
                  <th className="px-4 py-3 text-[12px] font-semibold uppercase tracking-wide">
                    Área
                  </th>
                  {columnasMatriz.map((c, i) => (
                    <th
                      key={c}
                      className={`px-3 py-3 text-center text-[12px] font-semibold uppercase tracking-wide ${
                        i === col ? "bg-emerald-600" : ""
                      }`}
                    >
                      {c}
                      {i === col && (
                        <span className="ml-1 text-emerald-200">·tú</span>
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {matriz.map((fila) => (
                  <tr key={fila.area} className="border-t border-line bg-white">
                    <td className="px-4 py-2.5 align-middle text-[13px] font-semibold text-ink">
                      {fila.area}
                    </td>
                    {fila.niveles.map((nivel, i) => (
                      <td
                        key={i}
                        className={`px-3 py-2.5 text-center ${
                          i === col ? "bg-emerald-50/70" : ""
                        }`}
                      >
                        <span
                          className={`inline-block rounded-full px-2.5 py-1 text-[11px] font-semibold ${chipNivel[nivel]}`}
                        >
                          {nivelInfo[nivel].corto}
                        </span>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Leyenda */}
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {ordenLeyenda.map((nivel) => (
            <div key={nivel} className="flex items-start gap-2.5">
              <span
                className={`mt-0.5 inline-block flex-none rounded-full px-2.5 py-1 text-[11px] font-semibold ${chipNivel[nivel]}`}
              >
                {nivelInfo[nivel].corto}
              </span>
              <p className="text-[12.5px] leading-snug text-copy">
                <span className="font-semibold text-ink">
                  {nivelInfo[nivel].label}.
                </span>{" "}
                {nivelInfo[nivel].desc}
              </p>
            </div>
          ))}
        </div>
      </Seccion>

      {/* 3 · Funciones del cargo */}
      <Seccion n={3} titulo="Funciones del cargo de RR.HH.">
        <p className="-mt-1 mb-4 max-w-3xl text-[13px] leading-relaxed text-copy">
          {funcionesIntro}
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          {funciones.map((f) => (
            <div
              key={f.bloque}
              className="rounded-2xl border border-line bg-white p-5"
            >
              <div className="flex items-center gap-2.5">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                <h3 className="font-display text-[15px] font-semibold text-ink">
                  {f.bloque}
                </h3>
              </div>
              <p className="mt-2 text-[13px] leading-relaxed text-copy">
                {f.detalle}
              </p>
            </div>
          ))}
        </div>
      </Seccion>
    </div>
  );
}
