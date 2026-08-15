"use client";

import {
  Fragment,
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Logo } from "@/components/brand/Logo";
import { api } from "@/lib/api";
import { sesionActiva } from "@/lib/auth";
import {
  CAPAS,
  GRUPOS,
  GUIAS,
  FORMULAS,
  OPCIONES,
  EJEMPLOS,
  VALORES_SUGERIDOS,
  RRHH_AREAS,
  RRHH_CAPS,
  type Capa,
} from "@/lib/marco";

interface Valor {
  nombre: string;
  conducta: string;
}
interface Foda {
  fortalezas: string[];
  oportunidades: string[];
  debilidades: string[];
  amenazas: string[];
  desafio: string;
}
interface ItemPuente {
  /** Capacidades/personas que el objetivo necesita. Varias por objetivo. */
  caps: string[];
  areas: string[];
}
interface PuenteRrhh {
  map: Record<string, ItemPuente>;
  evp: string;
}
const ITEM_PUENTE_VACIO: ItemPuente = { caps: [], areas: [] };

// Los Marcos guardados antes de que las capacidades fueran múltiples traen
// `cap: string`. Se normaliza al cargar para no perder lo ya escrito.
function normalizarPuente(v: unknown): PuenteRrhh {
  const p = (v ?? {}) as {
    map?: Record<string, { cap?: unknown; caps?: unknown; areas?: unknown }>;
    evp?: unknown;
  };
  const map: Record<string, ItemPuente> = {};
  for (const [obj, it] of Object.entries(p.map ?? {})) {
    const caps = Array.isArray(it?.caps)
      ? (it.caps as unknown[]).filter(
          (x): x is string => typeof x === "string" && x.trim() !== "",
        )
      : typeof it?.cap === "string" && it.cap.trim() !== ""
        ? [it.cap.trim()]
        : [];
    const areas = Array.isArray(it?.areas)
      ? (it.areas as unknown[]).filter(
          (x): x is string => typeof x === "string",
        )
      : [];
    map[obj] = { caps, areas };
  }
  return { map, evp: typeof p.evp === "string" ? p.evp : "" };
}
interface EmpresaDatos {
  nombre: string;
  tamano: string;
  sector: string;
  actividad: string;
}
interface Marco {
  empresa: EmpresaDatos;
  proposito: string;
  mision: string;
  vision: string;
  propuestaValor: string;
  foda: Foda;
  valores: Valor[];
  objetivos: string[];
  estrategias: string[];
  iniciativas: string[];
  kpis: string[];
  seguimiento: string[];
  puenteRrhh: PuenteRrhh;
}

const VACIO: Marco = {
  empresa: { nombre: "", tamano: "", sector: "", actividad: "" },
  proposito: "",
  mision: "",
  vision: "",
  propuestaValor: "",
  foda: {
    fortalezas: [],
    oportunidades: [],
    debilidades: [],
    amenazas: [],
    desafio: "",
  },
  valores: [],
  objetivos: [],
  estrategias: [],
  iniciativas: [],
  kpis: [],
  seguimiento: [],
  puenteRrhh: { map: {}, evp: "" },
};

// Capas "esenciales" vs "para profundizar" (como el HTML).

// Paleta por etapa. Cada etapa del recorrido tiene un acento saturado (`fuerte`)
// que se usa en el riel, el nodo numerado y el título; el tinte (`tinte`) es muy
// suave y solo aparece como fondo del panel abierto, para que el texto y los
// campos blancos mantengan contraste.
const GRUPO_COLOR: Record<
  string,
  { fuerte: string; tinte: string; borde: string; label: string }
> = {
  inicio: {
    fuerte: "#3B5A8F",
    tinte: "#F4F6FB",
    borde: "#D9E1F0",
    label: "Dónde estamos",
  },
  rumbo: {
    fuerte: "#0F9168",
    tinte: "#F0FAF5",
    borde: "#CBEBDC",
    label: "A dónde vamos",
  },
  ejecucion: {
    fuerte: "#6D4AE0",
    tinte: "#F6F3FE",
    borde: "#DED4FB",
    label: "Cómo llegamos",
  },
  control: {
    fuerte: "#B87708",
    tinte: "#FFF8EC",
    borde: "#F5DFB8",
    label: "Cómo medimos",
  },
  personas: {
    fuerte: "#2563EB",
    tinte: "#F1F6FE",
    borde: "#CFDFFB",
    label: "Las personas",
  },
};

// El acento de la etapa que se está editando. Lo consumen los campos (chips,
// textareas) para teñir foco y estado "listo" sin pasarlo por cada call site.
const AcentoCtx = createContext<string>("#0F9168");

const TAMANOS = [
  "Microempresa (1-9)",
  "Pequeña (10-49)",
  "Mediana (50-199)",
  "Grande (200+)",
];
const SECTORES = [
  "Comercio / Retail",
  "Alimentos / Gastronomía",
  "Producción / Manufactura",
  "Construcción",
  "Logística / Transporte",
  "Servicios profesionales",
  "Tecnología / Software",
  "Salud",
  "Educación",
  "Consultoría",
  "Otro",
];

function capaLlena(c: Capa, m: Marco): boolean {
  switch (c.key) {
    case "diag":
      return (
        m.foda.fortalezas.length > 0 ||
        m.foda.oportunidades.length > 0 ||
        m.foda.debilidades.length > 0 ||
        m.foda.amenazas.length > 0 ||
        m.foda.desafio.trim() !== ""
      );
    case "idmvv":
      return (
        m.proposito.trim() !== "" ||
        m.mision.trim() !== "" ||
        m.vision.trim() !== "" ||
        m.valores.length > 0
      );
    case "pv":
      return m.propuestaValor.trim() !== "";
    case "obj":
      return m.objetivos.length > 0;
    case "estr":
      return m.estrategias.length > 0;
    case "inic":
      return m.iniciativas.length > 0;
    case "kpi":
      return m.kpis.length > 0;
    case "seg":
      return m.seguimiento.length > 0;
    case "rrhh":
      return (
        m.puenteRrhh.evp.trim() !== "" ||
        Object.values(m.puenteRrhh.map).some(
          (x) => x.caps.length > 0 || x.areas.length > 0,
        )
      );
    default:
      return false;
  }
}

// Visual "cómo se encadena — el mismo ejemplo, capa por capa": solo aparece en
// las capas objetivos → estrategias → iniciativas → KPIs (como en el HTML).
const CADENA = [
  { k: "obj", lbl: "Objetivo", ex: "Subir ventas 20%" },
  { k: "estr", lbl: "Estrategia", ex: "Abrir canal online" },
  { k: "inic", lbl: "Iniciativa", ex: "Implementar un CRM" },
  { k: "kpi", lbl: "Indicador", ex: "Ventas online / mes" },
];

function Cadena({ capaKey }: { capaKey: string }) {
  if (!CADENA.some((c) => c.k === capaKey)) return null;
  return (
    <div className="mt-4 rounded-xl border border-line bg-paper-2/50 p-3.5">
      <p className="text-[11.5px] font-semibold uppercase tracking-wide text-muted">
        Cómo se encadena: el mismo ejemplo, capa por capa
      </p>
      <div className="mt-2.5 flex flex-wrap items-stretch gap-1.5">
        {CADENA.map((c, i) => (
          <Fragment key={c.k}>
            <div
              className={`min-w-[108px] flex-1 rounded-lg border px-2.5 py-2 ${
                c.k === capaKey
                  ? "border-emerald-400 bg-emerald-50"
                  : "border-line bg-white"
              }`}
            >
              <div
                className={`text-[10px] font-bold uppercase tracking-wide ${
                  c.k === capaKey ? "text-emerald-700" : "text-muted"
                }`}
              >
                {c.lbl}
              </div>
              <div className="mt-0.5 text-[12.5px] leading-tight text-ink">
                {c.ex}
              </div>
            </div>
            {i < CADENA.length - 1 && (
              <div className="self-center text-[13px] text-muted">→</div>
            )}
          </Fragment>
        ))}
      </div>
    </div>
  );
}

// Campos de contenido del Marco (para tomar solo estos del ClienteSuite y no
// arrastrar id/clienteSuiteId/ultimaEdicion al estado).
const CAMPOS_MARCO = [
  "proposito",
  "mision",
  "vision",
  "propuestaValor",
  "foda",
  "valores",
  "objetivos",
  "estrategias",
  "iniciativas",
  "kpis",
  "seguimiento",
  "puenteRrhh",
] as const;

// El estado `marco` lleva además `empresa` (razón social, tamaño, sector,
// rubro), que se muestra en el encabezado pero NO se guarda acá: vive en el
// ClienteSuite y no está en el DTO del backend. Antes se mandaba igual y el
// servidor lo descartaba en silencio; ahora el backend rechaza los campos que
// no conoce, así que hay que mandar exactamente lo que es del Marco.
function soloCamposMarco(m: Marco) {
  return Object.fromEntries(CAMPOS_MARCO.map((k) => [k, m[k]]));
}

export function MarcoEstrategico({
  embedded = false,
}: {
  embedded?: boolean;
} = {}) {
  // El Marco es solo para un Cliente Suite con sesión: se identifica por el
  // clienteSuiteId de la sesión y se guarda contra su ClienteSuite.
  const [clienteSuiteId] = useState<number | null>(() =>
    typeof window === "undefined"
      ? null
      : (sesionActiva()?.clienteSuiteId ?? null),
  );
  const [marco, setMarco] = useState<Marco | null>(null);
  const [abierta, setAbierta] = useState(0); // índice de la capa expandida
  const [modo, setModo] = useState<"crear" | "resumen">("crear");
  const [guardando, setGuardando] = useState(false);
  const [guardado, setGuardado] = useState(true);
  const [guardarError, setGuardarError] = useState(false);
  const [cargaError, setCargaError] = useState(false);
  const [recarga, setRecarga] = useState(0); // fuerza recargar al reintentar
  const primera = useRef(true);

  // Al cambiar de vista (crear ↔ resumen), volver arriba.
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [modo]);

  // Carga: una sola llamada por clienteSuiteId trae empresa + marco.
  useEffect(() => {
    if (!clienteSuiteId) return; // sin sesión válida: lo maneja el render
    let vivo = true;
    api
      .get<{
        empresa?: {
          razonSocial?: string;
          tamano?: string;
          sector?: string;
          rubro?: string;
        } | null;
        marcoEstrategico?: Partial<Marco> | null;
      }>(`/clientes-suite/${clienteSuiteId}`)
      .then((cs) => {
        if (!vivo) return;
        const s = (cs.marcoEstrategico ?? {}) as Record<string, unknown>;
        const limpio: Record<string, unknown> = {};
        for (const k of CAMPOS_MARCO) if (s[k] != null) limpio[k] = s[k];
        setCargaError(false);
        const nuevoMarco: Marco = {
          ...VACIO,
          ...(limpio as Partial<Marco>),
          // Normaliza el puente: convierte el `cap` único de versiones previas.
          puenteRrhh: normalizarPuente(limpio.puenteRrhh),
          // Los datos de empresa vienen del ClienteSuite (no se editan aquí).
          empresa: {
            nombre: cs.empresa?.razonSocial ?? "",
            tamano: cs.empresa?.tamano ?? "",
            sector: cs.empresa?.sector ?? "",
            actividad: cs.empresa?.rubro ?? "",
          },
        };
        setMarco(nuevoMarco);
        // Si el Marco ya está completo (todas las capas llenas), se abre en la
        // vista resumen ("ver mi Marco"), no en el editor. Si falta algo, sigue
        // en modo edición para completarlo.
        if (CAPAS.every((c) => capaLlena(c, nuevoMarco))) setModo("resumen");
      })
      .catch(() => {
        // No caemos a VACIO: un formulario vacío editable podría sobrescribir
        // el Marco real al guardar. Mostramos error + reintentar.
        if (vivo) setCargaError(true);
      });
    return () => {
      vivo = false;
    };
  }, [clienteSuiteId, recarga]);

  // Autosave (debounce): PUT por clienteSuiteId.
  useEffect(() => {
    if (!marco || !clienteSuiteId) return;
    if (primera.current) {
      primera.current = false;
      return;
    }
    const t = setTimeout(() => {
      setGuardado(false);
      setGuardando(true);
      api
        .put(`/marco-estrategico/${clienteSuiteId}`, soloCamposMarco(marco))
        .then(() => {
          setGuardado(true);
          setGuardarError(false);
        })
        .catch(() => setGuardarError(true))
        .finally(() => setGuardando(false));
    }, 1000);
    return () => clearTimeout(t);
  }, [marco, clienteSuiteId]);

  const completas = useMemo(
    () => (marco ? CAPAS.filter((c) => capaLlena(c, marco)).length : 0),
    [marco],
  );

  if (!clienteSuiteId)
    return (
      <div className="py-24 text-center">
        <p className="text-sm text-rose-600">
          No pudimos identificar tu empresa. Vuelve a iniciar sesión.
        </p>
      </div>
    );

  if (cargaError && !marco)
    return (
      <div className="py-24 text-center">
        <p className="text-sm text-rose-600">
          No pudimos cargar tu Marco Estratégico.
        </p>
        <button
          onClick={() => {
            setCargaError(false);
            setRecarga((n) => n + 1);
          }}
          className="mt-3 rounded-xl bg-navy-900 px-4 py-2 text-[13px] font-semibold text-ondark transition-colors hover:bg-navy-800"
        >
          Reintentar
        </button>
      </div>
    );

  if (!marco)
    return (
      <div
        className={`flex items-center justify-center ${embedded ? "py-24" : "min-h-screen bg-paper"}`}
      >
        <p className="text-sm text-muted">Cargando tu Marco Estratégico…</p>
      </div>
    );

  if (modo === "resumen")
    return (
      <ResumenMarco
        marco={marco}
        embedded={embedded}
        onVolver={() => setModo("crear")}
      />
    );

  const setEmpresa = (patch: Partial<EmpresaDatos>) =>
    setMarco((m) => (m ? { ...m, empresa: { ...m.empresa, ...patch } } : m));

  // Abre una capa y hace scroll suave a ella (para el clic en la capa y para el
  // botón "Siguiente capa").
  const abrirCapa = (idx: number) => {
    setAbierta(idx);
    requestAnimationFrame(() =>
      document
        .getElementById(`capa-${CAPAS[idx].key}`)
        ?.scrollIntoView({ behavior: "smooth", block: "start" }),
    );
  };

  return (
    <main className={embedded ? "bg-paper" : "min-h-screen bg-paper"}>
      {/* Topbar (solo en la página suelta; dentro de la Suite ya hay barra superior) */}
      {!embedded && (
        <header className="sticky top-0 z-30 border-b border-line bg-navy-900 text-ondark">
          <div className="dg-shell flex items-center justify-between py-3.5">
            <Logo variant="light" height={30} />
            <p
              className={`text-[12px] ${guardarError ? "text-rose-300" : "text-ondark-soft"}`}
            >
              {guardando
                ? "Guardando…"
                : guardarError
                  ? "No se pudo guardar"
                  : guardado
                    ? "Guardado ✓"
                    : "…"}
            </p>
          </div>
        </header>
      )}

      <div className="dg-shell py-10">
        {embedded && (
          <p
            className={`mb-1 text-right text-[12px] ${guardarError ? "text-rose-600" : "text-muted"}`}
          >
            {guardando
              ? "Guardando…"
              : guardarError
                ? "No se pudo guardar. Reintenta editando"
                : guardado
                  ? "Guardado ✓"
                  : ""}
          </p>
        )}
        {/* Hero: las 5 etapas del recorrido son la portada de la página */}
        <header className="dg-fade-up overflow-hidden rounded-2xl bg-navy-900 text-ondark">
          <div className="px-6 py-8 sm:px-9 sm:py-10">
            <h1 className="font-display text-3xl font-bold tracking-tight sm:text-[40px] sm:leading-[1.05]">
              Marco Estratégico
            </h1>
            <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-ondark-soft">
              Nueve capas que bajan de la intención al indicador. Se guarda
              automáticamente mientras escribes.
            </p>
          </div>

          {/* Las 5 etapas, en fila: el mapa de la página antes de recorrerla */}
          <div className="grid grid-cols-2 border-t border-white/10 sm:grid-cols-5">
            {GRUPOS.map((g, gi) => {
              const gc = GRUPO_COLOR[g.grupo];
              const delGrupo = CAPAS.filter((c) => c.grupo === g.grupo);
              const listas = delGrupo.filter((c) => capaLlena(c, marco)).length;
              return (
                <button
                  key={g.grupo}
                  onClick={() => {
                    const idx = CAPAS.findIndex((c) => c.grupo === g.grupo);
                    if (idx >= 0) abrirCapa(idx);
                  }}
                  className="group border-b border-r border-white/10 px-4 py-4 text-left transition-colors last:border-r-0 hover:bg-white/5 sm:border-b-0"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2 w-2 flex-none rounded-full"
                      style={{ backgroundColor: gc.fuerte }}
                    />
                    <span className="font-display text-[11px] font-bold tabular-nums text-white/40">
                      {String(gi + 1).padStart(2, "0")}
                    </span>
                  </div>
                  <p className="mt-1.5 font-display text-[13.5px] font-semibold leading-tight text-ondark">
                    {g.label}
                  </p>
                  <p className="mt-1 text-[11.5px] tabular-nums text-white/45">
                    {listas} de {delGrupo.length}
                  </p>
                </button>
              );
            })}
          </div>
        </header>

        {embedded && (marco.empresa.nombre || marco.empresa.sector) && (
          <p className="mt-4 text-[13.5px] font-semibold text-emerald-700">
            {[marco.empresa.nombre, marco.empresa.sector, marco.empresa.tamano]
              .filter(Boolean)
              .join(" · ")}
          </p>
        )}

        {/* Datos de la empresa (embebido: vienen del ClienteSuite, no se editan) */}
        {!embedded && (
          <section className="mt-8 rounded-2xl border border-line bg-white p-6">
            <h2 className="font-display text-[15px] font-bold text-ink">
              Datos de la empresa{" "}
              <span className="ml-1 text-[12px] font-normal text-muted">
                orientan los ejemplos de cada capa hacia tu negocio
              </span>
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-[1.4fr_1fr_1.1fr]">
              <label className="block text-[12.5px] font-semibold text-ink">
                Nombre de la empresa
                <input
                  value={marco.empresa.nombre}
                  onChange={(e) => setEmpresa({ nombre: e.target.value })}
                  placeholder="Ej: Muebles del Sur"
                  className="mt-1.5 w-full rounded-xl border border-line bg-paper px-3.5 py-2 text-[14px] font-normal text-ink outline-none focus:border-emerald-500"
                />
              </label>
              <label className="block text-[12.5px] font-semibold text-ink">
                Tamaño
                <select
                  value={marco.empresa.tamano}
                  onChange={(e) => setEmpresa({ tamano: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-line bg-paper px-3.5 py-2 text-[14px] font-normal text-ink outline-none focus:border-emerald-500"
                >
                  <option value="">Selecciona…</option>
                  {TAMANOS.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </label>
              <label className="block text-[12.5px] font-semibold text-ink">
                Sector / industria
                <select
                  value={marco.empresa.sector}
                  onChange={(e) => setEmpresa({ sector: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-line bg-paper px-3.5 py-2 text-[14px] font-normal text-ink outline-none focus:border-emerald-500"
                >
                  <option value="">Selecciona…</option>
                  {SECTORES.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
            </div>
            <label className="mt-4 block text-[12.5px] font-semibold text-ink">
              ¿A qué se dedica la empresa?{" "}
              <span className="font-normal text-muted">
                qué vende, fabrica u ofrece
              </span>
              <textarea
                value={marco.empresa.actividad}
                onChange={(e) => setEmpresa({ actividad: e.target.value })}
                rows={2}
                placeholder="Ej: fabricamos y vendemos muebles a medida para hogares y oficinas."
                className="mt-1.5 w-full resize-y rounded-xl border border-line bg-paper px-3.5 py-2.5 text-[14px] font-normal leading-relaxed text-ink outline-none focus:border-emerald-500"
              />
            </label>
          </section>
        )}

        {/* Avance: una barra segmentada, un segmento por capa, coloreada por etapa */}
        <div className="mt-8 rounded-2xl border border-line bg-white p-5">
          <div className="flex items-baseline justify-between gap-3">
            <span className="font-display text-[15px] font-bold text-ink">
              Tu avance
            </span>
            <span className="text-[13px] text-muted">
              <strong className="font-display text-[19px] font-bold text-ink tabular-nums">
                {completas}
              </strong>
              <span className="mx-1">/</span>
              {CAPAS.length} capas
            </span>
          </div>
          <div className="mt-3 flex gap-1">
            {CAPAS.map((c) => {
              const gc = GRUPO_COLOR[c.grupo];
              const ok = capaLlena(c, marco);
              return (
                <span
                  key={c.key}
                  title={c.titulo}
                  className="h-2 flex-1 rounded-full transition-colors"
                  style={{ backgroundColor: ok ? gc.fuerte : "#E7E9EF" }}
                />
              );
            })}
          </div>
        </div>

        {/* Recorrido: 5 etapas, 9 capas colgando de un riel vertical */}
        <div className="mt-8">
          {GRUPOS.map((g) => {
            const gc = GRUPO_COLOR[g.grupo];
            const delGrupo = CAPAS.filter((c) => c.grupo === g.grupo);
            const listas = delGrupo.filter((c) => capaLlena(c, marco)).length;
            const etapaOk = listas === delGrupo.length;

            return (
              <section key={g.grupo} className="pb-2">
                {/* Cabecera de etapa */}
                <div className="flex items-center gap-3 pb-3 pt-5">
                  <span
                    className="font-display text-[13px] font-bold tabular-nums"
                    style={{ color: gc.fuerte }}
                  >
                    {String(
                      GRUPOS.findIndex((x) => x.grupo === g.grupo) + 1,
                    ).padStart(2, "0")}
                  </span>
                  <h2
                    className="font-display text-[17px] font-bold tracking-tight"
                    style={{ color: gc.fuerte }}
                  >
                    {g.label}
                  </h2>
                  <span
                    className="h-px flex-1"
                    style={{ backgroundColor: gc.borde }}
                  />
                  <span
                    className="flex-none rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums"
                    style={{
                      backgroundColor: etapaOk ? gc.fuerte : gc.tinte,
                      color: etapaOk ? "#fff" : gc.fuerte,
                    }}
                  >
                    {listas}/{delGrupo.length}
                  </span>
                </div>

                {/* Capas de la etapa, sobre el riel */}
                <div className="relative pl-11">
                  {/* Riel vertical */}
                  <span
                    className="absolute bottom-0 left-[15px] top-0 w-[2px]"
                    style={{ backgroundColor: gc.borde }}
                    aria-hidden
                  />

                  {delGrupo.map((capa) => {
                    const i = CAPAS.findIndex((c) => c.key === capa.key);
                    const activa = i === abierta;
                    const llena = capaLlena(capa, marco);
                    const orientado =
                      marco.empresa.nombre || marco.empresa.sector;

                    return (
                      <div key={capa.key} className="relative pb-3">
                        {/* Nodo en el riel */}
                        <span
                          className="absolute left-[-40px] top-4 flex h-8 w-8 items-center justify-center rounded-full text-[12px] font-bold transition-all"
                          style={
                            llena
                              ? { backgroundColor: gc.fuerte, color: "#fff" }
                              : activa
                                ? {
                                    backgroundColor: "#fff",
                                    color: gc.fuerte,
                                    boxShadow: `inset 0 0 0 2px ${gc.fuerte}`,
                                  }
                                : {
                                    backgroundColor: "#fff",
                                    color: "#9aa3b5",
                                    boxShadow: `inset 0 0 0 2px ${gc.borde}`,
                                  }
                          }
                          aria-hidden
                        >
                          {llena ? (
                            <svg
                              className="h-4 w-4"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth={3}
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            >
                              <polyline points="20 6 9 17 4 12" />
                            </svg>
                          ) : (
                            i + 1
                          )}
                        </span>

                        <div
                          className="overflow-hidden rounded-2xl border bg-white transition-shadow"
                          style={{
                            borderColor: activa ? gc.fuerte : gc.borde,
                            boxShadow: activa
                              ? "0 10px 30px rgba(12,26,51,0.10)"
                              : undefined,
                          }}
                        >
                          <button
                            id={`capa-${capa.key}`}
                            onClick={() =>
                              activa ? setAbierta(-1) : abrirCapa(i)
                            }
                            className="flex w-full scroll-mt-24 items-center gap-4 px-5 py-4 text-left transition-colors"
                            style={{
                              backgroundColor: activa ? gc.tinte : "#fff",
                            }}
                          >
                            <span className="min-w-0 flex-1">
                              <span
                                className="block font-display text-[16.5px] font-bold leading-tight"
                                style={{
                                  color: activa ? gc.fuerte : undefined,
                                }}
                              >
                                <span className={activa ? "" : "text-ink"}>
                                  {capa.titulo}
                                </span>
                              </span>
                              <span className="mt-0.5 block text-[13px] leading-snug text-muted">
                                {capa.preg}
                              </span>
                            </span>

                            {!llena && !activa && (
                              <span className="flex-none text-[11.5px] font-semibold text-muted">
                                Sin completar
                              </span>
                            )}

                            <svg
                              className={`h-4 w-4 flex-none text-muted transition-transform ${
                                activa ? "rotate-180" : ""
                              }`}
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth={2.5}
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              aria-hidden
                            >
                              <path d="m6 9 6 6 6-6" />
                            </svg>
                          </button>

                          {activa && (
                            <div
                              className="border-t"
                              style={{ borderColor: gc.borde }}
                            >
                              {/* Contexto de la capa */}
                              <div
                                className="px-5 py-4 sm:px-6"
                                style={{ backgroundColor: gc.tinte }}
                              >
                                <p className="text-[14px] leading-relaxed text-copy">
                                  {capa.intro}
                                </p>
                                <Cadena capaKey={capa.key} />
                                {orientado && (
                                  <p className="mt-3 text-[12.5px] font-semibold text-muted">
                                    Ejemplos orientados a{" "}
                                    <span style={{ color: gc.fuerte }}>
                                      {marco.empresa.nombre || "tu empresa"}
                                      {marco.empresa.sector
                                        ? ` · ${marco.empresa.sector}`
                                        : ""}
                                    </span>
                                  </p>
                                )}
                                {capa.vig && (
                                  <p
                                    className="mt-3 border-l-2 pl-3 text-[12.5px] leading-relaxed text-copy"
                                    style={{ borderColor: gc.fuerte }}
                                  >
                                    <strong className="font-semibold text-ink">
                                      Vigencia:
                                    </strong>{" "}
                                    {capa.vig}
                                  </p>
                                )}
                              </div>

                              {/* Zona de escritura */}
                              <div className="space-y-5 px-5 py-6 sm:px-6">
                                <CapaCampos
                                  capa={capa}
                                  marco={marco}
                                  setMarco={setMarco}
                                  acento={gc.fuerte}
                                />
                              </div>

                              {/* Pie */}
                              <div
                                className="flex items-center gap-3 border-t px-5 py-4 sm:px-6"
                                style={{
                                  borderColor: gc.borde,
                                  backgroundColor: gc.tinte,
                                }}
                              >
                                {llena ? (
                                  <span
                                    className="flex items-center gap-1.5 text-[12px] font-semibold"
                                    style={{ color: gc.fuerte }}
                                  >
                                    <svg
                                      className="h-3.5 w-3.5"
                                      viewBox="0 0 24 24"
                                      fill="none"
                                      stroke="currentColor"
                                      strokeWidth={3}
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      aria-hidden
                                    >
                                      <polyline points="20 6 9 17 4 12" />
                                    </svg>
                                    Capa completa
                                  </span>
                                ) : (
                                  <span className="text-[12px] text-muted">
                                    Se guarda automáticamente
                                  </span>
                                )}
                                <span className="flex-1" />
                                {i < CAPAS.length - 1 ? (
                                  <button
                                    onClick={() => abrirCapa(i + 1)}
                                    className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-[13px] font-semibold text-white transition-opacity hover:opacity-90"
                                    style={{ backgroundColor: gc.fuerte }}
                                  >
                                    Siguiente capa
                                    <svg
                                      className="h-3.5 w-3.5"
                                      viewBox="0 0 24 24"
                                      fill="none"
                                      stroke="currentColor"
                                      strokeWidth={2.5}
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      aria-hidden
                                    >
                                      <path d="m6 9 6 6 6-6" />
                                    </svg>
                                  </button>
                                ) : (
                                  <button
                                    onClick={() => setModo("resumen")}
                                    className="inline-flex items-center gap-2 rounded-xl bg-navy-900 px-4 py-2 text-[13px] font-semibold text-ondark transition-colors hover:bg-navy-800"
                                  >
                                    Ver mi Marco completo
                                    <svg
                                      className="h-3.5 w-3.5"
                                      viewBox="0 0 24 24"
                                      fill="none"
                                      stroke="currentColor"
                                      strokeWidth={2.5}
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      aria-hidden
                                    >
                                      <path d="M5 12h14M12 5l7 7-7 7" />
                                    </svg>
                                  </button>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>

        <div className="mt-8 text-center">
          <button
            onClick={() => setModo("resumen")}
            className="inline-flex items-center gap-2 rounded-xl bg-navy-900 px-6 py-3 text-sm font-semibold text-ondark transition-colors hover:bg-navy-800"
          >
            Ver mi Marco completo
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
            >
              <path d="M5 12h14M12 5l7 7-7 7" />
            </svg>
          </button>
        </div>
      </div>
    </main>
  );
}

// ── Validadores en vivo por campo (paridad con el HTML) ──────────────────────
const STOP_WORDS = new Set([
  "para",
  "pymes",
  "nuestra",
  "nuestro",
  "nuestros",
  "nuestras",
  "clientes",
  "cliente",
  "empresa",
  "empresas",
  "servicio",
  "servicios",
  "ofrecemos",
  "entregamos",
  "brindamos",
  "todos",
  "todas",
  "mejor",
  "calidad",
  "forma",
  "manera",
  "personas",
  "producto",
  "productos",
  "negocio",
  "trabajo",
]);
function norm(s: string) {
  return (s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}
function tokens(s: string) {
  return norm(s)
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !STOP_WORDS.has(w));
}
// Raíz aproximada: las primeras 4 letras. Basta para emparejar familias de
// palabras que un match exacto perdía ("muebles"/"mueble", "fabricamos"/
// "fábrica", "alimentos"/"alimentación"). Es deliberadamente generosa: un
// empate de más solo silencia un aviso, y estos avisos son solo sugerencias.
function raiz(w: string) {
  return w.slice(0, 4);
}
function comparteRaiz(a: string, b: string) {
  const A = new Set(tokens(a).map(raiz));
  return tokens(b).some((w) => A.has(raiz(w)));
}
// Palabras clave por sector (del HTML), para marcar/ordenar "para tu rubro".
const SECTORS_KW: Record<string, string[]> = {
  "Comercio / Retail": ["retail", "comercio", "consumo"],
  "Alimentos / Gastronomía": ["alimentos", "gastronomía", "consumo"],
  "Producción / Manufactura": ["producción", "industrial"],
  Construcción: ["construcción"],
  "Logística / Transporte": ["logística", "transporte"],
  "Servicios profesionales": [
    "servicios profesionales",
    "servicios",
    "técnicos",
  ],
  "Tecnología / Software": ["tecnología", "ingeniería"],
  Salud: ["salud"],
  Educación: ["educación"],
  Consultoría: ["consultoría", "b2b"],
  Otro: [],
};
function ejemploParaRubro(sector: string, rubro: string): boolean {
  if (!sector || !rubro) return false;
  const t = norm(rubro);
  const kws = SECTORS_KW[sector] ?? [];
  if (kws.some((k) => t.includes(norm(k)))) return true;
  // Fallback si el sector viene con otro texto (ej. del formulario del cliente).
  return norm(sector)
    .split(/[^a-z0-9]+/)
    .some((w) => w.length >= 4 && t.includes(w));
}
const TOPICS: Record<string, string[]> = {
  ventas: ["venta", "vender", "participacion", "ticket", "recompra", "canal"],
  margen: [
    "margen",
    "costo",
    "rentab",
    "merma",
    "flujo de caja",
    "cobranza",
    "precio",
  ],
  clientes: [
    "cliente",
    "satisfaccion",
    "nps",
    "fideliz",
    "reclamo",
    "devolucion",
    "retencion",
    "experiencia",
  ],
  personas: [
    "rotacion",
    "personal",
    "talento",
    "capacit",
    "equipo",
    "clima",
    "liderazgo",
    "ausentismo",
  ],
  procesos: [
    "proceso",
    "entrega",
    "digitaliz",
    "estandariz",
    "productividad",
    "inventario",
    "automatiz",
  ],
};
const TOPIC_LABEL: Record<string, string> = {
  ventas: "ventas",
  margen: "rentabilidad/costos",
  clientes: "clientes",
  personas: "personas",
  procesos: "procesos",
};
const TOPIC_KPI: Record<string, string> = {
  ventas: "Ventas mensuales ($)",
  margen: "Margen operacional (%)",
  clientes: "Satisfacción del cliente (NPS / encuesta)",
  personas: "Rotación de personal (%)",
  procesos: "Cumplimiento de entregas a tiempo (%)",
};
function topicsOf(text: string): string[] {
  const t = norm(text);
  return Object.keys(TOPICS).filter((k) =>
    TOPICS[k].some((w) => t.includes(w)),
  );
}
function recortar(s: string, n: number) {
  const t = s.trim();
  return t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t;
}
/** Temas que aparecen en los objetivos pero que ningún indicador mide. */
function temasSinIndicador(m: Marco): string[] {
  if (!m.objetivos.length) return [];
  const enObjetivos = new Set<string>();
  m.objetivos.forEach((o) => topicsOf(o).forEach((t) => enObjetivos.add(t)));
  const enKpis = new Set<string>();
  m.kpis.forEach((k) => topicsOf(k).forEach((t) => enKpis.add(t)));
  return [...enObjetivos].filter((t) => !enKpis.has(t));
}
/** El indicador que se ofrece para cerrar el primer tema sin medir. */
function kpiSugerido(m: Marco): string | null {
  const falta = temasSinIndicador(m);
  return falta.length ? (TOPIC_KPI[falta[0]] ?? null) : null;
}

// Devuelve un mensaje de advertencia para el campo, o null si está bien/vacío.
function validarCampo(campo: string, m: Marco): string | null {
  const act = m.empresa.actividad;
  // ¿El texto se apoya en el vocabulario del negocio? Compara contra la
  // actividad, el sector y el nombre, por raíz de palabra. Es una pista débil
  // (una misión con sinónimos puede no coincidir y estar perfecta), así que solo
  // se usa para sugerir, nunca para afirmar que está mal.
  const conNegocio = (v: string) =>
    !act.trim() ||
    comparteRaiz(v, act) ||
    comparteRaiz(v, m.empresa.sector) ||
    comparteRaiz(v, m.empresa.nombre);
  if (campo === "mision") {
    const v = m.mision;
    if (!v.trim()) return null;
    if (
      !/(cliente|para |familia|empresa|persona|pyme|hogar|comunidad|usuario|barrio|paciente|alumno)/.test(
        norm(v),
      )
    )
      return "¿Para quién? Tu misión debería decir a quién sirves (clientes, familias, empresas…).";
    if (v.trim().split(/\s+/).length < 6)
      return "Muy corta. Suma qué haces, para quién y qué te distingue.";
    if (!conNegocio(v))
      return "Revisa que se entienda a qué se dedica la empresa. Si ya se entiende con otras palabras, ignora este aviso.";
    return null;
  }
  if (campo === "vision") {
    const v = m.vision;
    if (!v.trim()) return null;
    if (!/(20\d\d|a[ñn]os?|d[eé]cada|plazo)/i.test(v))
      return 'Falta el horizonte: agrega un año o plazo (ej. "hacia 2030").';
    return null;
  }
  if (campo === "pv") {
    const v = m.propuestaValor;
    if (!v.trim()) return null;
    if (v.trim().split(/\s+/).length < 4)
      return "Muy corta. Di el beneficio que das + en qué eres distinto.";
    if (!conNegocio(v))
      return "Revisa que se entienda qué vendes o entregas. Si ya se entiende con otras palabras, ignora este aviso.";
    return null;
  }
  if (campo === "obj") {
    if (!m.objetivos.length) return null;
    const tmpl = m.objetivos.filter((l) => /__/.test(l));
    if (tmpl.length)
      return `Completa los números (__) en ${tmpl.length} objetivo(s): un objetivo necesita cifra y plazo.`;
    if (m.objetivos.some((l) => !/\d/.test(l)))
      return 'Algún objetivo no tiene número ni plazo. Ej: "subir ventas 20% en 12 meses".';
    return null;
  }
  if (campo === "kpi") {
    const falta = temasSinIndicador(m);
    if (falta.length) {
      const ejemplo = m.objetivos.find((o) => topicsOf(o).includes(falta[0]));
      return `Tu objetivo “${recortar(ejemplo ?? "", 48)}” habla de ${TOPIC_LABEL[falta[0]]}, pero ninguno de tus indicadores mide ese tema. Sin un indicador no vas a saber si lo estás cumpliendo.`;
    }
    return null;
  }
  if (campo === "estr") {
    if (!m.estrategias.length) return null;
    if (!m.objetivos.length)
      return "Marcaste estrategias, pero aún no defines objetivos. La estrategia es el camino hacia un objetivo: define primero a dónde vas.";
    return null;
  }
  return null;
}

// Chips de palabras para armar la frase (modo "construir").
const PALABRAS: Record<string, [string, string[]][]> = {
  proposito: [
    [
      "Para empezar",
      [
        "Existimos para",
        "Ayudar a",
        "Hacer que",
        "Que cada",
        "Mejorar la vida de",
        "Cuidar a",
        "Impulsar a",
        "Facilitar",
        "Acompañar a",
        "Conectar a",
      ],
    ],
  ],
  mision: [
    [
      "Verbos (en presente)",
      [
        "Ofrecemos",
        "Entregamos",
        "Brindamos",
        "Fabricamos",
        "Producimos",
        "Comercializamos",
        "Diseñamos",
        "Vendemos",
        "Distribuimos",
        "Elaboramos",
        "Reparamos",
        "Creamos",
        "Acompañamos a",
        "Resolvemos",
        "Asesoramos a",
      ],
    ],
    [
      "¿Para quién?",
      [
        "a las familias de nuestra comuna",
        "a las pymes de la región",
        "a empresas de todos los tamaños",
        "a nuestros clientes",
        "a hogares y oficinas",
        "a la industria local",
        "al comercio y al retail",
        "a personas y organizaciones",
      ],
    ],
    [
      "¿Qué nos diferencia?",
      [
        "con un trato cercano y humano",
        "cumpliendo siempre los plazos",
        "con la mejor calidad del rubro",
        "a un precio justo",
        "con rapidez y flexibilidad",
        "con soluciones a la medida",
        "en un lenguaje simple y claro",
        "con la entrega más rápida del mercado",
      ],
    ],
  ],
  vision: [
    [
      "Verbo (a futuro)",
      [
        "Ser el referente en",
        "Liderar",
        "Convertirnos en",
        "Posicionarnos como",
        "Consolidarnos como",
        "Ser reconocidos como",
        "Duplicar",
        "Expandirnos a",
      ],
    ],
    [
      "Ámbito (dónde)",
      [
        "en nuestra comuna",
        "en la Región Metropolitana",
        "en la zona centro",
        "en la zona sur",
        "a nivel nacional",
        "en nuestro rubro",
        "en el sur de Santiago",
      ],
    ],
    [
      "Logro concreto",
      [
        "con 3 locales operando",
        "duplicando nuestras ventas",
        "siendo el mejor lugar para trabajar del rubro",
        "con la mejor reputación del sector",
        "con presencia en todo Chile",
      ],
    ],
    [
      "Horizonte (cuándo)",
      ["hacia 2028", "hacia 2030", "en los próximos 5 años", "antes de 2032"],
    ],
  ],
  pv: [
    [
      "Para empezar",
      [
        "Entregamos",
        "Somos la opción que",
        "A diferencia de la competencia",
        "Lo que nos hace únicos es",
        "Elegirnos significa",
        "Nadie más te da",
      ],
    ],
    [
      "El beneficio que das",
      [
        "ahorras tiempo",
        "ahorras dinero",
        "te evitas problemas",
        "tienes todo en un solo lugar",
        "recibes atención personal",
        "tienes la mejor calidad",
        "tienes tranquilidad",
      ],
    ],
    [
      "Diferenciadores",
      [
        "más rápido",
        "más cercano",
        "más confiable",
        "a tu medida",
        "sin sorpresas",
        "a un precio justo",
        "sin letra chica",
        "con garantía",
      ],
    ],
  ],
};

// ── Vista de resumen (declaración del Marco) ─────────────────────────────────
function alertasCoherencia(m: Marco): string[] {
  const out: string[] = [];
  if (!m.mision.trim())
    out.push("Falta la misión: define qué hace la empresa hoy.");
  if (!m.vision.trim())
    out.push("Falta la visión: dónde quieres estar en 3 a 5 años.");
  if (!m.propuestaValor.trim()) out.push("Falta la propuesta de valor.");
  if (m.objetivos.length === 0)
    out.push("Faltan objetivos estratégicos (capa 4).");
  else if (m.kpis.length === 0)
    out.push("Tienes objetivos pero no indicadores (KPIs) para medirlos.");
  const conNombre = m.valores.filter((v) => v.nombre.trim());
  const sinConducta = conNombre.filter((v) => !v.conducta.trim()).length;
  if (sinConducta > 0)
    out.push(`${sinConducta} valor(es) sin conducta observable.`);
  if (conNombre.length > 0 && conNombre.length < 3)
    out.push("Define al menos 3 valores para que tengan fuerza como cultura.");
  return out;
}

// ── Modelo del documento ─────────────────────────────────────────────────────
// La pantalla, el Word y el PDF se arman desde esta misma estructura, para que
// el orden, los títulos y el contenido no se desincronicen entre las tres.

type BloqueDoc =
  | { tipo: "texto"; label: string; valor: string; destacado?: boolean }
  | { tipo: "lista"; label: string; items: string[] }
  | { tipo: "foda"; label: string; foda: Foda }
  | { tipo: "valores"; label: string; valores: Valor[] }
  | {
      tipo: "puente";
      label: string;
      filas: { objetivo: string; caps: string[]; areas: string[] }[];
    };

interface SeccionDoc {
  n: number;
  etapa: string;
  grupo: string;
  bloques: BloqueDoc[];
}

function documentoMarco(m: Marco): SeccionDoc[] {
  const etiqueta = (g: string) => GRUPOS.find((x) => x.grupo === g)?.label ?? g;
  const sec = (n: number, grupo: string, bloques: BloqueDoc[]): SeccionDoc => ({
    n,
    grupo,
    etapa: etiqueta(grupo),
    bloques,
  });

  return [
    sec(1, "inicio", [
      { tipo: "foda", label: "Diagnóstico (FODA)", foda: m.foda },
      { tipo: "texto", label: "Nuestro mayor desafío", valor: m.foda.desafio },
    ]),
    sec(2, "rumbo", [
      {
        tipo: "texto",
        label: "Propósito",
        valor: m.proposito,
        destacado: true,
      },
      { tipo: "texto", label: "Misión", valor: m.mision },
      { tipo: "texto", label: "Visión", valor: m.vision },
      {
        tipo: "valores",
        label: "Valores y conductas",
        valores: m.valores.filter((v) => v.nombre.trim()),
      },
      {
        tipo: "texto",
        label: "Propuesta de valor",
        valor: m.propuestaValor,
        destacado: true,
      },
    ]),
    sec(3, "ejecucion", [
      { tipo: "lista", label: "Objetivos estratégicos", items: m.objetivos },
      { tipo: "lista", label: "Estrategias", items: m.estrategias },
      { tipo: "lista", label: "Iniciativas y planes", items: m.iniciativas },
    ]),
    sec(4, "control", [
      { tipo: "lista", label: "Indicadores (KPIs)", items: m.kpis },
      { tipo: "lista", label: "Ritmo de seguimiento", items: m.seguimiento },
    ]),
    sec(5, "personas", [
      {
        tipo: "puente",
        label: "Qué personas necesita cada objetivo",
        filas: m.objetivos.map((o) => {
          const it = m.puenteRrhh.map[o] ?? ITEM_PUENTE_VACIO;
          return { objetivo: o, caps: it.caps, areas: it.areas };
        }),
      },
      {
        tipo: "texto",
        label: "Propuesta de valor al empleado (EVP)",
        valor: m.puenteRrhh.evp,
      },
    ]),
  ];
}

function descargarBlob(nombre: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nombre;
  a.click();
  URL.revokeObjectURL(url);
}

// Caracteres que Windows y macOS no aceptan en un nombre de archivo.
// El 92 es la barra invertida, puesta por código para no depender del escapado.
const ILEGALES_ARCHIVO = new Set([
  "<",
  ">",
  ":",
  '"',
  "/",
  String.fromCharCode(92),
  "|",
  "?",
  "*",
]);

/**
 * Nombre del archivo exportado: "Marco Estratégico - Compañía Juana SpA".
 * Conserva tildes y ñ (el navegador y el sistema de archivos manejan Unicode
 * sin problema) y solo descarta lo que el sistema rechaza. Se arma recorriendo
 * los caracteres en vez de con una clase de regex, que es fácil de escapar mal.
 */
function nombreArchivoMarco(nombreEmpresa: string): string {
  const base = ["Marco Estratégico", nombreEmpresa.trim()]
    .filter(Boolean)
    .join(" - ");
  let limpio = [...base]
    .filter((c) => !ILEGALES_ARCHIVO.has(c) && (c.codePointAt(0) ?? 0) > 31)
    .join("")
    .split(/\s+/)
    .join(" ")
    .trim();
  // Windows tampoco admite punto ni espacio al final del nombre.
  while (limpio.endsWith(".") || limpio.endsWith(" "))
    limpio = limpio.slice(0, -1);
  return limpio || "Marco Estratégico";
}

// ── Paleta y tipografía compartidas por Word y PDF ───────────────────────────
// Los dos documentos deben salir iguales, así que los colores y los tamaños se
// declaran una sola vez. Los tamaños están en PUNTOS: el PDF los usa tal cual y
// el Word los convierte a medios-puntos (×2), que es la unidad de docx.
const DOC_COLOR = {
  navy: "0C1A33",
  tinta: "1A2333",
  gris: "6B7280",
  emerald: "0F9168",
  emeraldClaro: "34D399",
  metaClara: "A6B2C9",
  actividadClara: "C2CCDD",
  reglaOscura: "2A3C5C",
  linea: "DDE1EA",
  ambarTexto: "8A5A08",
} as const;

// Arial en Word, Helvetica en PDF: son métricamente compatibles, así que el
// texto ocupa lo mismo y los dos archivos se ven igual.
const DOC_FUENTE_WORD = "Arial";

const DOC_PT = {
  portadaRotulo: 10,
  portadaTitulo: 25,
  portadaMeta: 10,
  portadaActividad: 10,
  avisoTitulo: 10.5,
  avisoItem: 9.5,
  etapaNumero: 11,
  etapaNombre: 15,
  subtitulo: 11.5,
  cuerpo: 10.5,
  destacado: 13,
  listaNumero: 9.5,
  fodaTitulo: 9.5,
  fodaEje: 9,
  fodaItem: 9,
  valorNombre: 10.5,
  valorConducta: 9.5,
  pie: 8,
} as const;

/** Puntos → medios-puntos, la unidad de tamaño de docx. */
const hp = (pt: number) => Math.round(pt * 2);

// ── Exportación a Word (.docx) ───────────────────────────────────────────────
// Se arma desde documentoMarco(), igual que la pantalla y el PDF, para que el
// orden, los títulos y el contenido sean los mismos. docx entra por import
// dinámico: no pesa en el bundle inicial, solo se baja cuando se exporta.
async function descargarWord(m: Marco, nombreArchivo: string) {
  const {
    Document,
    Packer,
    Paragraph,
    TextRun,
    AlignmentType,
    Table,
    TableRow,
    TableCell,
    WidthType,
    BorderStyle,
    ShadingType,
    Footer,
  } = await import("docx");

  const C = DOC_COLOR;
  const hex = (c: string) => c.replace("#", "");
  const secciones = documentoMarco(m);
  const alerts = alertasCoherencia(m);

  // Todo el texto pasa por acá: así ningún TextRun se queda sin fuente y
  // heredando el Calibri del tema de Word.
  const txt = (
    text: string,
    o: { pt?: number; color?: string; bold?: boolean; italics?: boolean } = {},
  ) =>
    new TextRun({
      text,
      font: DOC_FUENTE_WORD,
      size: hp(o.pt ?? DOC_PT.cuerpo),
      color: o.color ?? C.tinta,
      bold: o.bold,
      italics: o.italics,
    });

  const parrafo = (
    text: string,
    o: {
      pt?: number;
      color?: string;
      bold?: boolean;
      italics?: boolean;
      after?: number;
    } = {},
  ) =>
    new Paragraph({
      spacing: { after: o.after ?? 100 },
      children: [txt(text, o)],
    });

  const vacio = () =>
    parrafo("Sin completar", { color: C.gris, italics: true, pt: 9 });

  // Subtítulo de bloque. Sin HeadingLevel a propósito: los estilos Heading de
  // Word traen su propia fuente y color de tema y pisarían el diseño.
  const subtitulo = (text: string) =>
    new Paragraph({
      spacing: { before: 220, after: 90 },
      children: [txt(text, { pt: DOC_PT.subtitulo, bold: true })],
    });

  // Cabecera de etapa: "01   Dónde estamos" en su color, con regla debajo.
  const cabeceraEtapa = (n: number, etapa: string, color: string) =>
    new Paragraph({
      spacing: { before: 360, after: 140 },
      border: {
        bottom: {
          style: BorderStyle.SINGLE,
          size: 8,
          color: hex(color),
          space: 6,
        },
      },
      children: [
        txt(`${String(n).padStart(2, "0")}   `, {
          pt: DOC_PT.etapaNumero,
          bold: true,
          color: hex(color),
        }),
        txt(etapa, {
          pt: DOC_PT.etapaNombre,
          bold: true,
          color: hex(color),
        }),
      ],
    });

  const celdaFoda = (
    titulo: string,
    eje: string,
    items: string[],
    color: string,
    fondo: string,
  ) =>
    new TableCell({
      width: { size: 50, type: WidthType.PERCENTAGE },
      margins: { top: 130, bottom: 130, left: 160, right: 160 },
      shading: { type: ShadingType.CLEAR, fill: hex(fondo) },
      children: [
        new Paragraph({
          spacing: { after: 30 },
          children: [
            txt(titulo, {
              pt: DOC_PT.fodaTitulo,
              bold: true,
              color: hex(color),
            }),
          ],
        }),
        new Paragraph({
          spacing: { after: 110 },
          children: [txt(`(${eje})`, { pt: DOC_PT.fodaEje, color: C.gris })],
        }),
        ...(items.length
          ? items.map(
              (it) =>
                new Paragraph({
                  bullet: { level: 0 },
                  spacing: { after: 40 },
                  children: [txt(it, { pt: DOC_PT.fodaItem })],
                }),
            )
          : [vacio()]),
      ],
    });

  type NodoWord = InstanceType<typeof Paragraph> | InstanceType<typeof Table>;

  const bloqueAWord = (b: BloqueDoc, color: string): NodoWord[] => {
    if (b.tipo === "texto")
      return [
        subtitulo(b.label),
        b.valor.trim()
          ? parrafo(b.valor, {
              pt: b.destacado ? DOC_PT.destacado : DOC_PT.cuerpo,
              bold: b.destacado,
              color: b.destacado ? C.navy : C.tinta,
            })
          : vacio(),
      ];

    if (b.tipo === "lista")
      return [
        subtitulo(b.label),
        ...(b.items.length
          ? b.items.map(
              (it, i) =>
                new Paragraph({
                  spacing: { after: 70 },
                  indent: { left: 340, hanging: 340 },
                  children: [
                    txt(`${i + 1}.  `, {
                      pt: DOC_PT.listaNumero,
                      bold: true,
                      color: hex(color),
                    }),
                    txt(it),
                  ],
                }),
            )
          : [vacio()]),
      ];

    if (b.tipo === "foda") {
      const borde = {
        style: BorderStyle.SINGLE,
        size: 2,
        color: C.linea,
      };
      return [
        subtitulo(b.label),
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          borders: {
            top: borde,
            bottom: borde,
            left: borde,
            right: borde,
            insideHorizontal: borde,
            insideVertical: borde,
          },
          rows: [
            new TableRow({
              children: [
                celdaFoda(
                  "Fortalezas",
                  "interno - a favor",
                  b.foda.fortalezas,
                  "#0F9168",
                  "#F0FAF5",
                ),
                celdaFoda(
                  "Oportunidades",
                  "externo - a favor",
                  b.foda.oportunidades,
                  "#2563EB",
                  "#F1F6FE",
                ),
              ],
            }),
            new TableRow({
              children: [
                celdaFoda(
                  "Debilidades",
                  "interno - en contra",
                  b.foda.debilidades,
                  "#B87708",
                  "#FFF8EC",
                ),
                celdaFoda(
                  "Amenazas",
                  "externo - en contra",
                  b.foda.amenazas,
                  "#BE3455",
                  "#FEF2F4",
                ),
              ],
            }),
          ],
        }),
        new Paragraph({ spacing: { after: 140 }, children: [] }),
      ];
    }

    if (b.tipo === "valores")
      return [
        subtitulo(b.label),
        ...(b.valores.length
          ? b.valores.flatMap((v) => [
              new Paragraph({
                spacing: { before: 110, after: 30 },
                // Barra lateral en el color de la etapa, como en pantalla.
                border: {
                  left: {
                    style: BorderStyle.SINGLE,
                    size: 12,
                    color: hex(color),
                    space: 8,
                  },
                },
                children: [
                  txt(v.nombre, { pt: DOC_PT.valorNombre, bold: true }),
                ],
              }),
              new Paragraph({
                spacing: { after: 60 },
                indent: { left: 130 },
                children: [
                  v.conducta.trim()
                    ? txt(v.conducta, { pt: DOC_PT.valorConducta })
                    : txt("Sin conducta observable", {
                        pt: 9,
                        italics: true,
                        color: C.gris,
                      }),
                ],
              }),
            ])
          : [vacio()]),
      ];

    // puente
    return [
      subtitulo(b.label),
      ...(b.filas.length
        ? b.filas.flatMap((f) => [
            new Paragraph({
              spacing: { before: 160, after: 60 },
              children: [txt(f.objetivo, { bold: true })],
            }),
            new Paragraph({
              spacing: { after: 40 },
              indent: { left: 220 },
              children: [
                txt("Capacidades que necesita: ", {
                  pt: DOC_PT.valorConducta,
                  bold: true,
                  color: C.gris,
                }),
                txt(f.caps.length ? f.caps.join(", ") : "sin completar", {
                  pt: DOC_PT.valorConducta,
                  color: f.caps.length ? C.tinta : C.gris,
                  italics: !f.caps.length,
                }),
              ],
            }),
            new Paragraph({
              spacing: { after: 60 },
              indent: { left: 220 },
              children: [
                txt("Módulos de personas: ", {
                  pt: DOC_PT.valorConducta,
                  bold: true,
                  color: C.gris,
                }),
                txt(f.areas.length ? f.areas.join(", ") : "sin completar", {
                  pt: DOC_PT.valorConducta,
                  color: f.areas.length ? C.tinta : C.gris,
                  italics: !f.areas.length,
                }),
              ],
            }),
          ])
        : [vacio()]),
    ];
  };

  // ── Portada: banda navy, igual que en el PDF ──
  // Se logra sombreando párrafos consecutivos: quedan pegados y forman la banda.
  const bandaNavy = (
    hijos: InstanceType<typeof TextRun>[],
    o: { before?: number; after?: number } = {},
  ) =>
    new Paragraph({
      shading: { type: ShadingType.CLEAR, fill: C.navy },
      spacing: { before: o.before ?? 0, after: o.after ?? 0, line: 300 },
      indent: { left: 160, right: 160 },
      children: hijos,
    });

  const portada: NodoWord[] = [
    bandaNavy([txt(" ", { pt: 6 })], { before: 0 }),
    bandaNavy([
      txt("Marco Estratégico", {
        pt: DOC_PT.portadaRotulo,
        bold: true,
        color: C.emeraldClaro,
      }),
    ]),
    bandaNavy([
      txt(m.empresa.nombre || "Mi Compañía", {
        pt: DOC_PT.portadaTitulo,
        bold: true,
        color: "FFFFFF",
      }),
    ]),
    ...(m.empresa.sector || m.empresa.tamano
      ? [
          bandaNavy([
            txt(
              [m.empresa.sector, m.empresa.tamano].filter(Boolean).join(" - "),
              { pt: DOC_PT.portadaMeta, color: C.metaClara },
            ),
          ]),
        ]
      : []),
    ...(m.empresa.actividad.trim()
      ? [
          new Paragraph({
            shading: { type: ShadingType.CLEAR, fill: C.navy },
            spacing: { before: 60, after: 0, line: 300 },
            indent: { left: 160, right: 160 },
            border: {
              top: {
                style: BorderStyle.SINGLE,
                size: 6,
                color: C.reglaOscura,
                space: 8,
              },
            },
            children: [
              txt(m.empresa.actividad, {
                pt: DOC_PT.portadaActividad,
                color: C.actividadClara,
              }),
            ],
          }),
        ]
      : []),
    bandaNavy([txt(" ", { pt: 6 })], { after: 260 }),
  ];

  const revision: NodoWord[] = alerts.length
    ? [
        new Paragraph({
          spacing: { before: 120, after: 80 },
          shading: { type: ShadingType.CLEAR, fill: "FFF8EC" },
          indent: { left: 120, right: 120 },
          children: [
            txt(
              `Antes de compartirlo, revisa ${alerts.length} ${alerts.length === 1 ? "punto" : "puntos"}`,
              { pt: DOC_PT.avisoTitulo, bold: true, color: C.ambarTexto },
            ),
          ],
        }),
        ...alerts.map(
          (a) =>
            new Paragraph({
              bullet: { level: 0 },
              spacing: { after: 50 },
              children: [txt(a, { pt: DOC_PT.avisoItem, color: C.ambarTexto })],
            }),
        ),
      ]
    : [
        parrafo("Marco completo y coherente.", {
          color: C.emerald,
          bold: true,
          pt: 10,
          after: 160,
        }),
      ];

  const doc = new Document({
    // Fuente por defecto de todo el documento: si algún run se me escapara,
    // sale en Arial y no en el Calibri del tema.
    styles: {
      default: {
        document: {
          run: {
            font: DOC_FUENTE_WORD,
            size: hp(DOC_PT.cuerpo),
            color: C.tinta,
          },
        },
      },
    },
    sections: [
      {
        properties: {
          page: { margin: { top: 900, bottom: 900, left: 900, right: 900 } },
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  txt(
                    m.empresa.nombre
                      ? `${m.empresa.nombre} - Marco Estratégico`
                      : "Marco Estratégico",
                    { pt: DOC_PT.pie, color: C.gris },
                  ),
                ],
              }),
            ],
          }),
        },
        children: [
          ...portada,
          ...revision,
          ...secciones.flatMap((s) => {
            const color = GRUPO_COLOR[s.grupo].fuerte;
            return [
              cabeceraEtapa(s.n, s.etapa, color),
              ...s.bloques.flatMap((b) => bloqueAWord(b, color)),
            ];
          }),
        ],
      },
    ],
  });
  const blob = await Packer.toBlob(doc);
  descargarBlob(`${nombreArchivo}.docx`, blob);
}

// ── Exportación a PDF ────────────────────────────────────────────────────────
// jsPDF escribe el PDF por coordenadas: no rasteriza el DOM ni mide layout, así
// que no hay bucles de medición ni imágenes gigantes. El texto queda real
// (seleccionable y buscable). Import dinámico, como docx.
//
// Las fuentes base de jsPDF cubren Latin-1: tildes y ñ salen bien, pero glifos
// fuera de ese rango saldrían como cuadro. `seguro()` los sustituye antes de
// escribir, para que nunca se rompa el contenido.
function seguro(s: string): string {
  return (s || "")
    .replace(/[‘’‚‛]/g, "'")
    .replace(/[“”„‟]/g, '"')
    .replace(/[–—―]/g, "-")
    .replace(/…/g, "...")
    .replace(/[→⇒]/g, "->")
    .replace(/✓|✔/g, "")
    .replace(/·/g, "-")
    .replace(/ /g, " ")
    .replace(/[​-‍﻿]/g, "");
}

async function descargarPdf(m: Marco, nombreArchivo: string) {
  // jsPDF expone el constructor como export nombrado; el `default` es el
  // namespace del módulo, no la clase.
  const { jsPDF: JsPDF } = await import("jspdf");
  const { default: autoTable } = await import("jspdf-autotable");

  const doc = new JsPDF({ unit: "pt", format: "a4" });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const MX = 48; // margen lateral
  const ANCHO = W - MX * 2;
  const PIE = 54; // espacio reservado al pie
  let y = 0;

  const rgb = (hex: string): [number, number, number] => {
    const h = hex.replace("#", "");
    return [
      parseInt(h.slice(0, 2), 16),
      parseInt(h.slice(2, 4), 16),
      parseInt(h.slice(4, 6), 16),
    ];
  };
  // Mismos colores y tamaños que el Word: salen de DOC_COLOR / DOC_PT.
  const C = DOC_COLOR;
  const TINTA = rgb(C.tinta);
  const GRIS = rgb(C.gris);
  const NAVY = rgb(C.navy);

  /** Reserva `alto` puntos; si no caben, abre página nueva. */
  const espacio = (alto: number) => {
    if (y + alto > H - PIE) {
      doc.addPage();
      y = 56;
    }
  };

  /** Escribe texto con salto de línea automático y avanza `y`. */
  const escribir = (
    txt: string,
    opts: {
      size?: number;
      bold?: boolean;
      italic?: boolean;
      color?: [number, number, number];
      x?: number;
      ancho?: number;
      lh?: number;
      after?: number;
    } = {},
  ) => {
    const size = opts.size ?? 10;
    const lh = opts.lh ?? size * 1.45;
    const x = opts.x ?? MX;
    const ancho = opts.ancho ?? ANCHO;
    doc.setFont(
      "helvetica",
      opts.bold ? "bold" : opts.italic ? "italic" : "normal",
    );
    doc.setFontSize(size);
    doc.setTextColor(...(opts.color ?? TINTA));
    for (const linea of doc.splitTextToSize(seguro(txt), ancho) as string[]) {
      espacio(lh);
      doc.text(linea, x, y + size * 0.85);
      y += lh;
    }
    y += opts.after ?? 0;
  };

  const vacio = (x?: number) =>
    escribir("Sin completar", {
      size: 9,
      italic: true,
      color: GRIS,
      x,
      after: 2,
    });

  const subtitulo = (txt: string) => {
    espacio(30);
    y += 10;
    escribir(txt, { size: DOC_PT.subtitulo, bold: true, after: 4 });
  };

  // ── Portada: banda navy con el nombre de la empresa ──
  const actividad = m.empresa.actividad.trim();
  const meta = [m.empresa.sector, m.empresa.tamano].filter(Boolean).join(" - ");
  doc.setFont("helvetica", "normal");
  doc.setFontSize(DOC_PT.portadaActividad);
  const lineasAct = actividad
    ? (doc.splitTextToSize(seguro(actividad), ANCHO) as string[])
    : [];
  const altoBanda =
    116 + (meta ? 16 : 0) + (lineasAct.length ? 14 + lineasAct.length * 14 : 0);

  doc.setFillColor(...NAVY);
  doc.rect(0, 0, W, altoBanda, "F");

  y = 40;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(DOC_PT.portadaRotulo);
  doc.setTextColor(...rgb(C.emeraldClaro));
  doc.text("Marco Estrategico", MX, y);

  y += 26;
  doc.setFontSize(DOC_PT.portadaTitulo);
  doc.setTextColor(255, 255, 255);
  for (const linea of doc.splitTextToSize(
    seguro(m.empresa.nombre || "Mi Compañía"),
    ANCHO,
  ) as string[]) {
    doc.text(linea, MX, y);
    y += 29;
  }

  if (meta) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(DOC_PT.portadaMeta);
    doc.setTextColor(...rgb(C.metaClara));
    doc.text(seguro(meta), MX, y);
    y += 16;
  }

  if (lineasAct.length) {
    y += 6;
    doc.setDrawColor(...rgb(C.reglaOscura));
    doc.setLineWidth(0.7);
    doc.line(MX, y, W - MX, y);
    y += 14;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(DOC_PT.portadaActividad);
    doc.setTextColor(...rgb(C.actividadClara));
    for (const linea of lineasAct) {
      doc.text(linea, MX, y);
      y += 14;
    }
  }

  y = altoBanda + 26;

  // ── Revisión de coherencia ──
  const alerts = alertasCoherencia(m);
  if (alerts.length) {
    escribir(
      `Antes de compartirlo, revisa ${alerts.length} ${alerts.length === 1 ? "punto" : "puntos"}`,
      {
        size: DOC_PT.avisoTitulo,
        bold: true,
        color: rgb(C.ambarTexto),
        after: 3,
      },
    );
    for (const a of alerts) {
      escribir(`•  ${a}`, {
        size: DOC_PT.avisoItem,
        color: rgb(C.ambarTexto),
        x: MX + 8,
        ancho: ANCHO - 8,
      });
    }
    y += 8;
  } else {
    escribir("Marco completo y coherente.", {
      size: 10,
      bold: true,
      color: rgb(C.emerald),
      after: 8,
    });
  }

  // ── Las 5 etapas ──
  for (const s of documentoMarco(m)) {
    const color = GRUPO_COLOR[s.grupo].fuerte;
    const c = rgb(color);

    // Cabecera de etapa: número en cuadrado + nombre + regla
    espacio(52);
    y += 14;
    doc.setFillColor(...c);
    doc.roundedRect(MX, y, 26, 26, 5, 5, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(DOC_PT.etapaNumero);
    doc.setTextColor(255, 255, 255);
    doc.text(String(s.n).padStart(2, "0"), MX + 13, y + 17.5, {
      align: "center",
    });
    doc.setFontSize(DOC_PT.etapaNombre);
    doc.setTextColor(...c);
    doc.text(seguro(s.etapa), MX + 36, y + 18);
    y += 32;
    doc.setDrawColor(...c);
    doc.setLineWidth(1);
    doc.line(MX, y, W - MX, y);
    y += 12;

    for (const b of s.bloques) {
      if (b.tipo === "texto") {
        subtitulo(b.label);
        if (b.valor.trim())
          escribir(b.valor, {
            size: b.destacado ? DOC_PT.destacado : DOC_PT.cuerpo,
            bold: b.destacado,
            color: b.destacado ? NAVY : TINTA,
            after: 2,
          });
        else vacio();
        continue;
      }

      if (b.tipo === "lista") {
        subtitulo(b.label);
        if (!b.items.length) {
          vacio();
          continue;
        }
        b.items.forEach((it, i) => {
          const n = `${i + 1}.`;
          espacio(16);
          doc.setFont("helvetica", "bold");
          doc.setFontSize(DOC_PT.listaNumero);
          doc.setTextColor(...c);
          doc.text(n, MX, y + 9);
          escribir(it, {
            size: DOC_PT.cuerpo,
            x: MX + 20,
            ancho: ANCHO - 20,
            after: 2,
          });
        });
        continue;
      }

      if (b.tipo === "foda") {
        subtitulo(b.label);
        const cuad: [string, string, string[], string, string][] = [
          [
            "Fortalezas",
            "interno - a favor",
            b.foda.fortalezas,
            "#0F9168",
            "#F0FAF5",
          ],
          [
            "Oportunidades",
            "externo - a favor",
            b.foda.oportunidades,
            "#2563EB",
            "#F1F6FE",
          ],
          [
            "Debilidades",
            "interno - en contra",
            b.foda.debilidades,
            "#B87708",
            "#FFF8EC",
          ],
          [
            "Amenazas",
            "externo - en contra",
            b.foda.amenazas,
            "#BE3455",
            "#FEF2F4",
          ],
        ];
        const celda = (q: (typeof cuad)[number]) =>
          `${q[0]}\n(${q[1]})\n\n${q[2].length ? q[2].map((x) => `•  ${x}`).join("\n") : "Sin completar"}`;
        autoTable(doc, {
          startY: y + 2,
          margin: { left: MX, right: MX },
          theme: "grid",
          styles: {
            font: "helvetica",
            fontSize: DOC_PT.fodaItem,
            cellPadding: 8,
            textColor: TINTA,
            lineColor: rgb(C.linea),
            lineWidth: 0.7,
            valign: "top",
          },
          body: [
            [celda(cuad[0]), celda(cuad[1])],
            [celda(cuad[2]), celda(cuad[3])],
          ],
          columnStyles: {
            0: { cellWidth: ANCHO / 2 },
            1: { cellWidth: ANCHO / 2 },
          },
          didParseCell: (d) => {
            const q = cuad[d.row.index * 2 + d.column.index];
            d.cell.styles.fillColor = rgb(q[4]);
          },
          // El título del cuadrante va en el color del cuadrante y en negrita.
          didDrawCell: (d) => {
            const q = cuad[d.row.index * 2 + d.column.index];
            doc.setFont("helvetica", "bold");
            doc.setFontSize(DOC_PT.fodaTitulo);
            doc.setTextColor(...rgb(q[3]));
            doc.text(seguro(q[0]), d.cell.x + 8, d.cell.y + 16);
          },
          willDrawCell: (d) => {
            // Se borra el título del texto plano: lo dibuja didDrawCell en color.
            const txt = d.cell.text;
            if (Array.isArray(txt) && txt.length) txt[0] = "";
          },
        });
        const fin = (doc as unknown as { lastAutoTable?: { finalY: number } })
          .lastAutoTable?.finalY;
        y = (fin ?? y) + 10;
        continue;
      }

      if (b.tipo === "valores") {
        subtitulo(b.label);
        if (!b.valores.length) {
          vacio();
          continue;
        }
        for (const v of b.valores) {
          espacio(30);
          // Barra lateral en el color de la etapa
          const yIni = y;
          escribir(v.nombre, {
            size: DOC_PT.valorNombre,
            bold: true,
            x: MX + 10,
            ancho: ANCHO - 10,
          });
          if (v.conducta.trim())
            escribir(v.conducta, {
              size: DOC_PT.valorConducta,
              x: MX + 10,
              ancho: ANCHO - 10,
              after: 4,
            });
          else
            escribir("Sin conducta observable", {
              size: 9,
              italic: true,
              color: GRIS,
              x: MX + 10,
              ancho: ANCHO - 10,
              after: 4,
            });
          doc.setDrawColor(...c);
          doc.setLineWidth(2);
          doc.line(MX + 1, yIni + 1, MX + 1, y - 4);
        }
        continue;
      }

      // puente
      subtitulo(b.label);
      if (!b.filas.length) {
        vacio();
        continue;
      }
      for (const f of b.filas) {
        espacio(40);
        y += 4;
        escribir(f.objetivo, { size: DOC_PT.cuerpo, bold: true, after: 2 });
        escribir(
          `Capacidades que necesita: ${f.caps.length ? f.caps.join(", ") : "sin completar"}`,
          {
            size: DOC_PT.valorConducta,
            color: f.caps.length ? TINTA : GRIS,
            x: MX + 12,
            ancho: ANCHO - 12,
          },
        );
        escribir(
          `Módulos de personas: ${f.areas.length ? f.areas.join(", ") : "sin completar"}`,
          {
            size: DOC_PT.valorConducta,
            color: f.areas.length ? TINTA : GRIS,
            x: MX + 12,
            ancho: ANCHO - 12,
            after: 4,
          },
        );
      }
    }
  }

  // ── Pie: nombre de la empresa y paginación, en todas las páginas ──
  const paginas = doc.getNumberOfPages();
  const pie = m.empresa.nombre
    ? `${m.empresa.nombre} - Marco Estratégico`
    : "Marco Estratégico";
  for (let p = 1; p <= paginas; p++) {
    doc.setPage(p);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(DOC_PT.pie);
    doc.setTextColor(...GRIS);
    doc.text(seguro(pie), MX, H - 26);
    doc.text(`${p} / ${paginas}`, W - MX, H - 26, { align: "right" });
  }

  doc.save(`${nombreArchivo}.pdf`);
}

function Vacio() {
  return (
    <span className="text-[14px] italic text-muted/70">Sin completar</span>
  );
}

/** Subtítulo de bloque: un título real, no una etiqueta. */
function Subtitulo({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="font-display text-[14.5px] font-bold text-ink">
      {children}
    </h3>
  );
}

/** Cabecera de etapa: el número del recorrido + su nombre, en su color. */
function CabeceraEtapa({
  n,
  etapa,
  color,
}: {
  n: number;
  etapa: string;
  color: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <span
        className="flex h-9 w-9 flex-none items-center justify-center rounded-xl font-display text-[14px] font-bold text-white"
        style={{ backgroundColor: color }}
      >
        {String(n).padStart(2, "0")}
      </span>
      <h2
        className="font-display text-[20px] font-bold tracking-tight"
        style={{ color }}
      >
        {etapa}
      </h2>
      <span className="h-px flex-1" style={{ backgroundColor: `${color}33` }} />
    </div>
  );
}

/** Un bloque del documento, con su subtítulo y su contenido. */
function BloqueDocumento({
  bloque,
  color,
}: {
  bloque: BloqueDoc;
  color: string;
}) {
  if (bloque.tipo === "texto")
    return (
      <div>
        <Subtitulo>{bloque.label}</Subtitulo>
        <p
          className={`mt-1.5 whitespace-pre-line leading-relaxed ${
            bloque.destacado
              ? "font-display text-[19px] font-semibold text-navy-900"
              : "text-[15px] text-copy"
          }`}
        >
          {bloque.valor.trim() ? bloque.valor : <Vacio />}
        </p>
      </div>
    );

  if (bloque.tipo === "lista")
    return (
      <div>
        <div className="flex items-baseline gap-2">
          <Subtitulo>{bloque.label}</Subtitulo>
          {bloque.items.length > 0 && (
            <span className="text-[12px] tabular-nums text-muted">
              {bloque.items.length}
            </span>
          )}
        </div>
        {bloque.items.length ? (
          <ol className="mt-2 space-y-1.5">
            {bloque.items.map((it, i) => (
              <li
                key={i}
                className="flex gap-2.5 text-[15px] leading-relaxed text-copy"
              >
                <span
                  className="mt-0.5 flex-none font-display text-[12px] font-bold tabular-nums"
                  style={{ color }}
                >
                  {i + 1}
                </span>
                <span className="min-w-0">{it}</span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-1.5">
            <Vacio />
          </p>
        )}
      </div>
    );

  if (bloque.tipo === "foda") {
    // FODA es una matriz de verdad: interno/externo × a favor/en contra.
    const celdas = [
      {
        t: "Fortalezas",
        eje: "interno · a favor",
        items: bloque.foda.fortalezas,
        c: "#0F9168",
        bg: "#F0FAF5",
        bd: "#CBEBDC",
      },
      {
        t: "Oportunidades",
        eje: "externo · a favor",
        items: bloque.foda.oportunidades,
        c: "#2563EB",
        bg: "#F1F6FE",
        bd: "#CFDFFB",
      },
      {
        t: "Debilidades",
        eje: "interno · en contra",
        items: bloque.foda.debilidades,
        c: "#B87708",
        bg: "#FFF8EC",
        bd: "#F5DFB8",
      },
      {
        t: "Amenazas",
        eje: "externo · en contra",
        items: bloque.foda.amenazas,
        c: "#BE3455",
        bg: "#FEF2F4",
        bd: "#F8D2DB",
      },
    ];
    return (
      <div>
        <Subtitulo>{bloque.label}</Subtitulo>
        <div className="mt-2.5 grid gap-3 sm:grid-cols-2">
          {celdas.map((q) => (
            <div
              key={q.t}
              className="rounded-xl border p-4"
              style={{ backgroundColor: q.bg, borderColor: q.bd }}
            >
              <p
                className="font-display text-[13.5px] font-bold"
                style={{ color: q.c }}
              >
                {q.t}
              </p>
              <p className="mt-0.5 text-[11px] text-muted">{q.eje}</p>
              {q.items.length ? (
                <ul className="mt-2.5 space-y-1.5">
                  {q.items.map((it, i) => (
                    <li
                      key={i}
                      className="flex gap-2 text-[14px] leading-snug text-ink"
                    >
                      <span
                        className="mt-[7px] h-1 w-1 flex-none rounded-full"
                        style={{ backgroundColor: q.c }}
                      />
                      <span className="min-w-0">{it}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2">
                  <Vacio />
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (bloque.tipo === "valores")
    return (
      <div>
        <Subtitulo>{bloque.label}</Subtitulo>
        {bloque.valores.length ? (
          <dl className="mt-2.5 space-y-2.5">
            {bloque.valores.map((v, i) => (
              <div
                key={i}
                className="border-l-2 pl-3.5"
                style={{ borderColor: color }}
              >
                <dt className="font-display text-[15px] font-bold text-ink">
                  {v.nombre}
                </dt>
                <dd className="mt-0.5 text-[14px] leading-relaxed text-copy">
                  {v.conducta.trim() || (
                    <span className="italic text-muted/70">
                      Sin conducta observable
                    </span>
                  )}
                </dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="mt-1.5">
            <Vacio />
          </p>
        )}
      </div>
    );

  // puente
  return (
    <div>
      <Subtitulo>{bloque.label}</Subtitulo>
      {bloque.filas.length ? (
        <div className="mt-2.5 space-y-2.5">
          {bloque.filas.map((f, i) => (
            <div
              key={i}
              className="rounded-xl border border-line bg-paper/50 p-4"
            >
              <p className="font-display text-[14.5px] font-semibold leading-snug text-ink">
                {f.objetivo}
              </p>
              <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
                <div>
                  <p className="text-[11.5px] font-semibold text-muted">
                    Capacidades que necesita
                  </p>
                  {f.caps.length ? (
                    <ul className="mt-1 space-y-1">
                      {f.caps.map((c) => (
                        <li
                          key={c}
                          className="text-[13.5px] leading-snug text-copy"
                        >
                          {c}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-1">
                      <Vacio />
                    </p>
                  )}
                </div>
                <div>
                  <p className="text-[11.5px] font-semibold text-muted">
                    Módulos de personas
                  </p>
                  {f.areas.length ? (
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {f.areas.map((a) => (
                        <span
                          key={a}
                          className="rounded-md px-2 py-0.5 text-[12px] font-medium text-white"
                          style={{ backgroundColor: color }}
                        >
                          {a}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-1">
                      <Vacio />
                    </p>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="mt-1.5">
          <Vacio />
        </p>
      )}
    </div>
  );
}

function ResumenMarco({
  marco,
  onVolver,
  embedded = false,
}: {
  marco: Marco;
  onVolver: () => void;
  embedded?: boolean;
}) {
  const alerts = alertasCoherencia(marco);
  const secciones = documentoMarco(marco);
  const nombreArchivo = nombreArchivoMarco(marco.empresa.nombre);

  // Las bibliotecas entran por import dinámico, así que generar tarda un
  // instante: se bloquean los botones y se avisa si algo falla.
  const [exportando, setExportando] = useState<"word" | "pdf" | null>(null);
  const [errorExport, setErrorExport] = useState(false);
  const exportar = async (formato: "word" | "pdf") => {
    setExportando(formato);
    setErrorExport(false);
    try {
      if (formato === "word") await descargarWord(marco, nombreArchivo);
      else await descargarPdf(marco, nombreArchivo);
    } catch {
      setErrorExport(true);
    } finally {
      setExportando(null);
    }
  };

  // Botones outline: navy sobre header oscuro (página suelta) o ink sobre claro
  // (embebido en la Suite, donde la barra superior ya es la de la Suite).
  const btnOutline = embedded
    ? "rounded-lg border border-line px-3.5 py-1.5 text-[13px] font-semibold text-ink transition-colors hover:bg-paper-2"
    : "rounded-lg border border-white/20 px-3.5 py-1.5 text-[13px] font-semibold text-ondark-soft transition-colors hover:bg-white/5 hover:text-ondark";
  const btnPrimary =
    "rounded-lg bg-emerald-500 px-3.5 py-1.5 text-[13px] font-semibold text-navy-900 hover:bg-emerald-400";

  return (
    <main className={embedded ? "bg-paper" : "min-h-screen bg-paper"}>
      <header
        className={
          embedded
            ? "sticky top-0 z-20 border-b border-line bg-paper/95 backdrop-blur"
            : "sticky top-0 z-30 border-b border-line bg-navy-900 text-ondark"
        }
      >
        <div
          className={`flex items-center justify-between gap-3 py-3.5 ${embedded ? "px-1" : "dg-shell"}`}
        >
          {embedded ? (
            <p className="text-[13px] font-semibold text-ink">
              Tu Marco completo
            </p>
          ) : (
            <Logo variant="light" height={30} />
          )}
          <div className="flex flex-wrap gap-2">
            <button onClick={onVolver} className={btnOutline}>
              Volver a editar
            </button>
            <button
              onClick={() => void exportar("word")}
              disabled={exportando !== null}
              className={`inline-flex items-center gap-1.5 ${btnPrimary} disabled:opacity-50`}
            >
              <svg
                className="h-3.5 w-3.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden
              >
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" />
              </svg>
              {exportando === "word" ? "Generando…" : "Word"}
            </button>
            <button
              onClick={() => void exportar("pdf")}
              disabled={exportando !== null}
              className={`inline-flex items-center gap-1.5 ${btnPrimary} disabled:opacity-50`}
            >
              <svg
                className="h-3.5 w-3.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden
              >
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" />
              </svg>
              {exportando === "pdf" ? "Generando…" : "PDF"}
            </button>
          </div>
        </div>
      </header>

      <div className="dg-shell py-10">
        {errorExport && (
          <p className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] text-rose-700">
            No pudimos generar el archivo. Vuelve a intentarlo.
          </p>
        )}
        <article className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
          {/* Portada del documento */}
          <div className="bg-navy-900 px-6 py-8 text-ondark sm:px-10 sm:py-10">
            <p className="text-[13px] font-semibold text-emerald-400">
              Marco Estratégico
            </p>
            <h1 className="mt-1.5 font-display text-3xl font-bold tracking-tight sm:text-[38px] sm:leading-[1.1]">
              {marco.empresa.nombre || "Mi Compañía"}
            </h1>
            {(marco.empresa.sector || marco.empresa.tamano) && (
              <p className="mt-2 text-[13.5px] text-ondark-soft">
                {[marco.empresa.sector, marco.empresa.tamano]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            )}
            {marco.empresa.actividad.trim() && (
              <p className="mt-4 max-w-2xl border-t border-white/10 pt-4 text-[14.5px] leading-relaxed text-ondark-soft">
                {marco.empresa.actividad}
              </p>
            )}
          </div>

          {/* Revisión de coherencia: solo pesa cuando hay algo que revisar */}
          {alerts.length ? (
            <div className="border-b border-amber-200 bg-amber-50 px-6 py-5 sm:px-10">
              <h2 className="flex items-center gap-2 font-display text-[14.5px] font-bold text-amber-900">
                <svg
                  className="h-4 w-4 flex-none"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden
                >
                  <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                  <line x1="12" y1="9" x2="12" y2="13" />
                  <line x1="12" y1="17" x2="12.01" y2="17" />
                </svg>
                Antes de compartirlo, revisa {alerts.length}{" "}
                {alerts.length === 1 ? "punto" : "puntos"}
              </h2>
              <ul className="mt-2 space-y-1">
                {alerts.map((a, i) => (
                  <li
                    key={i}
                    className="flex gap-2 text-[13.5px] leading-relaxed text-amber-800"
                  >
                    <span className="mt-[7px] h-1 w-1 flex-none rounded-full bg-amber-600" />
                    <span className="min-w-0">{a}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <div className="flex items-center gap-2 border-b border-emerald-200 bg-emerald-50 px-6 py-3.5 text-[13.5px] font-semibold text-emerald-800 sm:px-10">
              <svg
                className="h-4 w-4 flex-none"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden
              >
                <polyline points="20 6 9 17 4 12" />
              </svg>
              Tu Marco está completo y coherente.
            </div>
          )}

          {/* Las 5 etapas del recorrido, en orden */}
          <div className="px-6 py-8 sm:px-10">
            {secciones.map((s, si) => {
              const color = GRUPO_COLOR[s.grupo].fuerte;
              return (
                <section
                  key={s.grupo}
                  className={si > 0 ? "mt-10 border-t border-line pt-8" : ""}
                >
                  <CabeceraEtapa n={s.n} etapa={s.etapa} color={color} />
                  <div className="mt-5 space-y-6">
                    {s.bloques.map((b, bi) => (
                      <BloqueDocumento key={bi} bloque={b} color={color} />
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        </article>
      </div>
    </main>
  );
}

// ── Campos por capa ──────────────────────────────────────────────────────────
function CapaCampos({
  capa,
  marco,
  setMarco,
  acento,
}: {
  capa: Capa;
  marco: Marco;
  setMarco: React.Dispatch<React.SetStateAction<Marco | null>>;
  acento: string;
}) {
  return (
    <AcentoCtx.Provider value={acento}>
      <CapaCamposInterno capa={capa} marco={marco} setMarco={setMarco} />
    </AcentoCtx.Provider>
  );
}

function CapaCamposInterno({
  capa,
  marco,
  setMarco,
}: {
  capa: Capa;
  marco: Marco;
  setMarco: React.Dispatch<React.SetStateAction<Marco | null>>;
}) {
  const set = (patch: Partial<Marco>) =>
    setMarco((m) => (m ? { ...m, ...patch } : m));
  const setFoda = (patch: Partial<Foda>) =>
    setMarco((m) => (m ? { ...m, foda: { ...m.foda, ...patch } } : m));

  switch (capa.key) {
    case "diag":
      return (
        <>
          <SelectorChips
            label="Fortalezas"
            sub="adentro, a favor"
            guia={GUIAS["foda.fortalezas"]}
            opciones={OPCIONES["foda.fortalezas"]}
            seleccion={marco.foda.fortalezas}
            onChange={(v) => setFoda({ fortalezas: v })}
          />
          <SelectorChips
            label="Oportunidades"
            sub="afuera, a favor"
            guia={GUIAS["foda.oportunidades"]}
            opciones={OPCIONES["foda.oportunidades"]}
            seleccion={marco.foda.oportunidades}
            onChange={(v) => setFoda({ oportunidades: v })}
          />
          <SelectorChips
            label="Debilidades"
            sub="adentro, en contra"
            guia={GUIAS["foda.debilidades"]}
            opciones={OPCIONES["foda.debilidades"]}
            seleccion={marco.foda.debilidades}
            onChange={(v) => setFoda({ debilidades: v })}
          />
          <SelectorChips
            label="Amenazas"
            sub="afuera, en contra"
            guia={GUIAS["foda.amenazas"]}
            opciones={OPCIONES["foda.amenazas"]}
            seleccion={marco.foda.amenazas}
            onChange={(v) => setFoda({ amenazas: v })}
          />
          <CampoTexto
            label="El mayor desafío hoy"
            sub="en una frase"
            guia={GUIAS["foda.desafio"]}
            ejemplos={EJEMPLOS["foda.desafio"]}
            sector={marco.empresa.sector}
            valor={marco.foda.desafio}
            onChange={(v) => setFoda({ desafio: v })}
          />
        </>
      );
    case "idmvv":
      return (
        <>
          <CampoTexto
            label="Propósito"
            sub='nuestro "por qué"'
            guia={GUIAS["id.proposito"]}
            formula={FORMULAS["id.proposito"]}
            ejemplos={EJEMPLOS["id.proposito"]}
            palabras={PALABRAS.proposito}
            sector={marco.empresa.sector}
            valor={marco.proposito}
            onChange={(v) => set({ proposito: v })}
          />
          <CampoTexto
            label="Misión"
            sub="qué hacemos hoy, para quién y cómo"
            guia={GUIAS["id.mision"]}
            formula={FORMULAS["id.mision"]}
            ejemplos={EJEMPLOS["id.mision"]}
            palabras={PALABRAS.mision}
            sector={marco.empresa.sector}
            validacion={validarCampo("mision", marco)}
            valor={marco.mision}
            onChange={(v) => set({ mision: v })}
          />
          <CampoTexto
            label="Visión"
            sub="dónde queremos estar en 3 a 5 años"
            guia={GUIAS["id.vision"]}
            formula={FORMULAS["id.vision"]}
            ejemplos={EJEMPLOS["id.vision"]}
            palabras={PALABRAS.vision}
            sector={marco.empresa.sector}
            validacion={validarCampo("vision", marco)}
            valor={marco.vision}
            onChange={(v) => set({ vision: v })}
          />
          <EditorValores
            valores={marco.valores}
            onChange={(v) => set({ valores: v })}
          />
        </>
      );
    case "pv":
      return (
        <CampoTexto
          label="Nuestra propuesta de valor"
          sub="el beneficio + en qué somos distintos"
          guia={GUIAS.pv}
          formula={FORMULAS.pv}
          ejemplos={EJEMPLOS.pv}
          palabras={PALABRAS.pv}
          sector={marco.empresa.sector}
          validacion={validarCampo("pv", marco)}
          valor={marco.propuestaValor}
          onChange={(v) => set({ propuestaValor: v })}
        />
      );
    case "obj":
      return (
        <SelectorChips
          label="Nuestros objetivos"
          sub="marca y edita los números"
          guia={GUIAS.obj}
          opciones={OPCIONES.obj}
          seleccion={marco.objetivos}
          validacion={validarCampo("obj", marco)}
          onChange={(v) => set({ objetivos: v })}
        />
      );
    case "estr":
      return (
        <SelectorChips
          label="Nuestras estrategias"
          sub="líneas de acción"
          guia={GUIAS.estr}
          opciones={OPCIONES.estr}
          seleccion={marco.estrategias}
          validacion={validarCampo("estr", marco)}
          onChange={(v) => set({ estrategias: v })}
        />
      );
    case "inic":
      return (
        <SelectorChips
          label="Nuestras iniciativas"
          sub="proyectos concretos"
          guia={GUIAS.inic}
          opciones={OPCIONES.inic}
          seleccion={marco.iniciativas}
          onChange={(v) => set({ iniciativas: v })}
        />
      );
    case "kpi":
      return (
        <SelectorChips
          label="Nuestros indicadores"
          sub="idealmente uno por objetivo"
          guia={GUIAS.kpi}
          opciones={OPCIONES.kpi}
          seleccion={marco.kpis}
          validacion={validarCampo("kpi", marco)}
          sugerido={kpiSugerido(marco)}
          onChange={(v) => set({ kpis: v })}
        />
      );
    case "seg":
      return (
        <SelectorChips
          label="Nuestro ritmo de seguimiento"
          sub="ritmo de revisión"
          guia={GUIAS.seg}
          opciones={OPCIONES.seg}
          seleccion={marco.seguimiento}
          onChange={(v) => set({ seguimiento: v })}
        />
      );
    case "rrhh":
      return <Puente marco={marco} setMarco={setMarco} />;
    default:
      return null;
  }
}

// ── Selector de chips (selección múltiple + texto libre) ─────────────────────
function SelectorChips({
  label,
  sub,
  guia,
  opciones,
  seleccion,
  validacion,
  sugerido,
  onChange,
}: {
  label: string;
  sub?: string;
  guia?: string;
  opciones: string[];
  seleccion: string[];
  validacion?: string | null;
  /** Valor que el aviso ofrece agregar de una vez (ej. el KPI que falta). */
  sugerido?: string | null;
  onChange: (v: string[]) => void;
}) {
  const [libre, setLibre] = useState("");
  const [ayuda, setAyuda] = useState(false);
  const [busca, setBusca] = useState("");
  // Edición en sitio de un chip ya agregado: `editando` guarda el valor original.
  const [editando, setEditando] = useState<string | null>(null);
  const [borrador, setBorrador] = useState("");
  const refLibre = useRef<HTMLInputElement | null>(null);
  const refEdit = useRef<HTMLInputElement | null>(null);

  const toggle = (o: string) =>
    onChange(
      seleccion.includes(o)
        ? seleccion.filter((x) => x !== o)
        : [...seleccion, o],
    );
  const quitar = (o: string) => onChange(seleccion.filter((x) => x !== o));
  const agregar = () => {
    const t = libre.trim();
    if (t && !seleccion.includes(t)) onChange([...seleccion, t]);
    setLibre("");
  };

  // Deja el cursor sobre el primer hueco `__` para que se complete de inmediato.
  const seleccionarHueco = (el: HTMLInputElement | null) => {
    if (!el) return;
    const i = el.value.indexOf("__");
    el.focus();
    if (i >= 0) el.setSelectionRange(i, i + 2);
  };

  // Una plantilla con huecos no se agrega tal cual: se carga en el campo para
  // completarla antes de que exista como objetivo.
  const tomarSugerencia = (o: string) => {
    if (o.includes("__")) {
      setLibre(o);
      requestAnimationFrame(() => seleccionarHueco(refLibre.current));
      return;
    }
    toggle(o);
  };

  const abrirEdicion = (s: string) => {
    setEditando(s);
    setBorrador(s);
    requestAnimationFrame(() => seleccionarHueco(refEdit.current));
  };
  const cerrarEdicion = () => {
    setEditando(null);
    setBorrador("");
  };
  const guardarEdicion = () => {
    if (editando === null) return;
    const t = borrador.trim();
    if (!t) {
      onChange(seleccion.filter((x) => x !== editando));
    } else if (t !== editando) {
      // Reemplaza en su posición y descarta duplicados.
      const reemplazado = seleccion.map((x) => (x === editando ? t : x));
      onChange(reemplazado.filter((x, i) => reemplazado.indexOf(x) === i));
    }
    cerrarEdicion();
  };

  const disponibles = opciones.filter((o) => !seleccion.includes(o));
  const disponiblesFiltrados = disponibles.filter(
    (o) =>
      !busca.trim() || o.toLowerCase().includes(busca.trim().toLowerCase()),
  );
  const tieneAyuda = !!guia || disponibles.length > 0;
  const acento = useContext(AcentoCtx);
  const lleno = seleccion.length > 0;
  const incompletos = seleccion.filter((s) => s.includes("__")).length;

  return (
    <div className="rounded-2xl border border-line bg-paper/50 p-5">
      <div className="flex items-baseline gap-2">
        <span
          className="mt-[7px] h-2 w-2 flex-none rounded-full transition-colors"
          style={{ backgroundColor: lleno ? acento : "#CBD1DC" }}
          aria-hidden
        />
        <h3 className="font-display text-[15px] font-bold text-ink">
          {label}
          {sub && (
            <span className="ml-2 text-[12px] font-normal text-muted">
              {sub}
            </span>
          )}
        </h3>
        {lleno && (
          <span
            className="ml-auto flex-none text-[12px] font-semibold tabular-nums"
            style={{ color: acento }}
          >
            {seleccion.length}
          </span>
        )}
      </div>

      {lleno && (
        <div className="mt-3 space-y-2">
          {seleccion.map((s) => {
            const pendiente = s.includes("__");
            const enEdicion = editando === s;

            if (enEdicion)
              return (
                <div key={s} className="flex gap-2">
                  <input
                    ref={refEdit}
                    value={borrador}
                    onChange={(e) => setBorrador(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        guardarEdicion();
                      }
                      if (e.key === "Escape") {
                        e.preventDefault();
                        cerrarEdicion();
                      }
                    }}
                    className="min-w-0 flex-1 rounded-lg bg-white px-3 py-2 text-[13.5px] text-ink outline-none"
                    style={{ boxShadow: `inset 0 0 0 2px ${acento}` }}
                  />
                  <button
                    onClick={guardarEdicion}
                    className="flex-none rounded-lg px-3 py-2 text-[12.5px] font-semibold text-white transition-opacity hover:opacity-90"
                    style={{ backgroundColor: acento }}
                  >
                    Listo
                  </button>
                  <button
                    onClick={cerrarEdicion}
                    className="flex-none rounded-lg px-2.5 py-2 text-[12.5px] font-semibold text-muted transition-colors hover:text-ink"
                  >
                    Cancelar
                  </button>
                </div>
              );

            return (
              <div
                key={s}
                className="flex items-center gap-2 rounded-lg py-1.5 pl-3 pr-2"
                style={
                  pendiente
                    ? {
                        backgroundColor: "#FFF8EC",
                        boxShadow: "inset 0 0 0 1.5px #F0C97A",
                      }
                    : { backgroundColor: acento }
                }
              >
                <button
                  onClick={() => abrirEdicion(s)}
                  className="min-w-0 flex-1 text-left text-[13.5px] font-medium"
                  style={{ color: pendiente ? "#8A5A08" : "#fff" }}
                  title="Editar"
                >
                  {pendiente ? (
                    <>
                      {/* Resalta cada hueco para que se vea qué falta llenar */}
                      {s.split("__").map((parte, k, arr) => (
                        <Fragment key={k}>
                          {parte}
                          {k < arr.length - 1 && (
                            <span className="mx-0.5 rounded bg-amber-200/80 px-1 font-bold text-amber-900">
                              __
                            </span>
                          )}
                        </Fragment>
                      ))}
                      <span className="ml-1.5 text-[11.5px] font-semibold uppercase tracking-wide text-amber-700">
                        · toca para completar
                      </span>
                    </>
                  ) : (
                    s
                  )}
                </button>
                <button
                  onClick={() => quitar(s)}
                  className="flex-none transition-opacity hover:opacity-100"
                  style={{
                    color: pendiente ? "#B47A1A" : "#fff",
                    opacity: 0.7,
                  }}
                  aria-label={`Quitar ${s}`}
                >
                  <svg
                    className="h-3.5 w-3.5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={3}
                    strokeLinecap="round"
                    aria-hidden
                  >
                    <path d="M18 6 6 18M6 6l12 12" />
                  </svg>
                </button>
              </div>
            );
          })}
        </div>
      )}

      {incompletos > 0 && (
        <p className="mt-2 text-[12px] font-semibold text-amber-700">
          {incompletos === 1
            ? "1 objetivo tiene huecos por completar. Tócalo para escribir la cifra y el plazo."
            : `${incompletos} objetivos tienen huecos por completar. Tócalos para escribir la cifra y el plazo.`}
        </p>
      )}

      <div className="mt-3 flex gap-2">
        <input
          ref={refLibre}
          value={libre}
          onChange={(e) => setLibre(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              agregar();
            }
          }}
          placeholder="Escribe uno propio y presiona Enter"
          className="flex-1 rounded-xl bg-white px-4 py-2.5 text-[14px] text-ink outline-none transition-shadow placeholder:text-muted/70"
          style={{ boxShadow: "inset 0 0 0 1.5px #DDE1EA" }}
          onFocus={(e) => {
            e.currentTarget.style.boxShadow = `inset 0 0 0 2px ${acento}`;
          }}
          onBlur={(e) => {
            e.currentTarget.style.boxShadow = "inset 0 0 0 1.5px #DDE1EA";
          }}
        />
        <button
          onClick={agregar}
          className="flex-none rounded-xl px-4 py-2.5 text-[13px] font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-40"
          style={{ backgroundColor: acento }}
          disabled={!libre.trim()}
        >
          Agregar
        </button>
      </div>

      {validacion && (
        <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3">
          <svg
            className="mt-0.5 h-4 w-4 flex-none text-amber-600"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
            <line x1="12" y1="9" x2="12" y2="13" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
          <div className="min-w-0 flex-1">
            <p className="text-[12.5px] leading-relaxed text-amber-800">
              {validacion}
            </p>
            {sugerido && !seleccion.includes(sugerido) && (
              <button
                onClick={() => onChange([...seleccion, sugerido])}
                className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-amber-700 px-3 py-1.5 text-[12.5px] font-semibold text-white transition-opacity hover:opacity-90"
              >
                <svg
                  className="h-3.5 w-3.5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden
                >
                  <path d="M12 5v14M5 12h14" />
                </svg>
                Agregar “{sugerido}”
              </button>
            )}
          </div>
        </div>
      )}

      {tieneAyuda && (
        <>
          <button
            onClick={() => setAyuda((v) => !v)}
            className="mt-3 inline-flex items-center gap-2 text-[13px] font-semibold underline decoration-dotted decoration-1 underline-offset-4 transition-opacity hover:opacity-70"
            style={{ color: acento }}
          >
            <svg
              className="h-3.5 w-3.5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
            >
              <circle cx="12" cy="12" r="10" />
              <path d="M12 16v-4M12 8h.01" />
            </svg>
            Ayúdame a construirla
            <svg
              className={`h-3.5 w-3.5 transition-transform ${ayuda ? "rotate-180" : ""}`}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </button>
          {ayuda && (
            <div className="mt-3 space-y-3 rounded-xl border border-line bg-white p-3.5">
              {guia && (
                <p className="text-[13px] leading-relaxed text-muted">{guia}</p>
              )}
              {disponibles.length > 0 && (
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[12px] font-semibold uppercase tracking-wide text-muted">
                      Toca para agregar
                    </p>
                    <span className="text-[11.5px] text-muted">
                      {disponiblesFiltrados.length} de {opciones.length}
                    </span>
                    {seleccion.length > 0 && (
                      <button
                        onClick={() => onChange([])}
                        className="text-[12px] text-muted transition-colors hover:text-ink"
                      >
                        Limpiar
                      </button>
                    )}
                  </div>
                  <input
                    value={busca}
                    onChange={(e) => setBusca(e.target.value)}
                    placeholder="Buscar en las sugerencias…"
                    className="mt-2 w-full rounded-lg border border-line bg-white px-3 py-2 text-[13px] text-ink outline-none focus:border-emerald-500"
                  />
                  <div className="mt-2 flex flex-wrap gap-2">
                    {disponiblesFiltrados.map((o) => {
                      const plantilla = o.includes("__");
                      return (
                        <button
                          key={o}
                          onClick={() => tomarSugerencia(o)}
                          title={
                            plantilla
                              ? "Plantilla: la completas antes de agregarla"
                              : undefined
                          }
                          className="inline-flex items-center gap-1.5 rounded-full border bg-white px-3 py-1 text-[13px] text-copy transition-colors hover:bg-paper-2"
                          style={{
                            borderColor: plantilla ? "#F0C97A" : undefined,
                          }}
                        >
                          {o}
                          {plantilla && (
                            <svg
                              className="h-3 w-3 flex-none text-amber-600"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth={2.5}
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              aria-hidden
                            >
                              <path d="M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
                            </svg>
                          )}
                        </button>
                      );
                    })}
                  </div>
                  {disponiblesFiltrados.some((o) => o.includes("__")) && (
                    <p className="mt-2 text-[11.5px] text-muted">
                      Las marcadas con lápiz son plantillas: al tocarlas se
                      cargan abajo para que escribas la cifra y el plazo.
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ── Campo de texto redactado (con fórmula + ejemplos) ────────────────────────
function CampoTexto({
  label,
  sub,
  guia,
  formula,
  ejemplos,
  palabras,
  sector,
  valor,
  validacion,
  onChange,
}: {
  label: string;
  sub?: string;
  guia?: string;
  formula?: string;
  ejemplos?: [string, string][];
  palabras?: [string, string[]][];
  sector?: string;
  valor: string;
  validacion?: string | null;
  onChange: (v: string) => void;
}) {
  const [ayuda, setAyuda] = useState(false);
  const [busca, setBusca] = useState("");
  const tieneAyuda = !!(
    guia ||
    formula ||
    (ejemplos && ejemplos.length > 0) ||
    (palabras && palabras.length > 0)
  );
  const q = busca.trim().toLowerCase();
  const ejemplosFiltrados = (ejemplos ?? [])
    .filter(([texto]) => !q || texto.toLowerCase().includes(q))
    .sort(
      (a, b) =>
        (ejemploParaRubro(sector ?? "", b[1]) ? 1 : 0) -
        (ejemploParaRubro(sector ?? "", a[1]) ? 1 : 0),
    );
  const agregarPalabra = (w: string) =>
    onChange(valor.trim() ? `${valor.trim()} ${w}` : w);
  const acento = useContext(AcentoCtx);
  const lleno = !!valor.trim();

  return (
    <div className="rounded-2xl border border-line bg-paper/50 p-5">
      <div className="flex items-baseline gap-2">
        {/* Punto de estado: gris vacío, acento lleno */}
        <span
          className="mt-[7px] h-2 w-2 flex-none rounded-full transition-colors"
          style={{ backgroundColor: lleno ? acento : "#CBD1DC" }}
          aria-hidden
        />
        <h3 className="font-display text-[15px] font-bold text-ink">
          {label}
          {sub && (
            <span className="ml-2 text-[12px] font-normal text-muted">
              {sub}
            </span>
          )}
        </h3>
      </div>
      <textarea
        value={valor}
        onChange={(e) => onChange(e.target.value)}
        rows={3}
        placeholder="Escríbelo aquí, o abre la ayuda para ver la fórmula y ejemplos."
        className="mt-3 w-full resize-y rounded-xl bg-white px-4 py-3 text-[14.5px] leading-relaxed text-ink outline-none transition-shadow placeholder:text-muted/70"
        style={{
          boxShadow: lleno
            ? `inset 0 0 0 1.5px ${acento}55`
            : "inset 0 0 0 1.5px #DDE1EA",
        }}
        onFocus={(e) => {
          e.currentTarget.style.boxShadow = `inset 0 0 0 2px ${acento}`;
        }}
        onBlur={(e) => {
          e.currentTarget.style.boxShadow = lleno
            ? `inset 0 0 0 1.5px ${acento}55`
            : "inset 0 0 0 1.5px #DDE1EA";
        }}
      />
      {validacion && (
        <div className="mt-2 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3">
          <svg
            className="mt-0.5 h-4 w-4 flex-none text-amber-600"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
            <line x1="12" y1="9" x2="12" y2="13" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
          <p className="text-[12.5px] leading-relaxed text-amber-800">
            {validacion}
          </p>
        </div>
      )}
      {tieneAyuda && (
        <>
          <button
            onClick={() => setAyuda((v) => !v)}
            className="mt-3 inline-flex items-center gap-2 text-[13px] font-semibold underline decoration-dotted decoration-1 underline-offset-4 transition-opacity hover:opacity-70"
            style={{ color: acento }}
          >
            <svg
              className="h-3.5 w-3.5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
            >
              <circle cx="12" cy="12" r="10" />
              <path d="M12 16v-4M12 8h.01" />
            </svg>
            Ayúdame a construirla
            <svg
              className={`h-3.5 w-3.5 transition-transform ${ayuda ? "rotate-180" : ""}`}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </button>
          {ayuda && (
            <div className="mt-3 space-y-3 rounded-xl border border-line bg-white p-3.5">
              {formula && (
                <p className="rounded-lg bg-paper-2/60 px-3 py-2 text-[12.5px] text-copy">
                  <strong className="text-ink">Fórmula:</strong> {formula}
                </p>
              )}
              {guia && (
                <p className="text-[13px] leading-relaxed text-muted">
                  <strong className="text-ink">Ayuda-memoria:</strong> {guia}
                </p>
              )}
              {palabras?.map(([titulo, ws]) => (
                <div key={titulo}>
                  <p className="text-[12px] font-semibold text-muted">
                    {titulo}
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {ws.map((w) => (
                      <button
                        key={w}
                        onClick={() => agregarPalabra(w)}
                        className="rounded-full border border-line bg-white px-2.5 py-1 text-[12.5px] text-copy transition-colors hover:border-emerald-300 hover:bg-emerald-50"
                      >
                        {w}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
              {ejemplos && ejemplos.length > 0 && (
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[12px] font-semibold uppercase tracking-wide text-muted">
                      Ejemplos (toca para usar)
                    </p>
                    <button
                      onClick={() => onChange("")}
                      className="text-[12px] text-muted transition-colors hover:text-ink"
                    >
                      Limpiar campo
                    </button>
                  </div>
                  <input
                    value={busca}
                    onChange={(e) => setBusca(e.target.value)}
                    placeholder="Buscar en los ejemplos…"
                    className="mt-2 w-full rounded-lg border border-line bg-white px-3 py-2 text-[13px] text-ink outline-none focus:border-emerald-500"
                  />
                  <div className="mt-2 flex flex-col gap-2">
                    {ejemplosFiltrados.map(([texto, rubro]) => {
                      const match = !!sector && ejemploParaRubro(sector, rubro);
                      return (
                        <button
                          key={texto}
                          onClick={() => onChange(texto)}
                          className={`rounded-xl border bg-white px-3.5 py-2 text-left text-[13px] leading-relaxed text-copy transition-colors hover:bg-emerald-50 ${
                            match
                              ? "border-emerald-300"
                              : "border-line hover:border-emerald-300"
                          }`}
                        >
                          {match && (
                            <span className="mb-0.5 block text-[10.5px] font-semibold uppercase tracking-wide text-emerald-700">
                              Para tu rubro
                            </span>
                          )}
                          {texto}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ── Editor de valores ────────────────────────────────────────────────────────
function EditorValores({
  valores,
  onChange,
}: {
  valores: Valor[];
  onChange: (v: Valor[]) => void;
}) {
  const set = (i: number, patch: Partial<Valor>) =>
    onChange(valores.map((v, idx) => (idx === i ? { ...v, ...patch } : v)));
  const quitar = (i: number) => onChange(valores.filter((_, idx) => idx !== i));
  const agregarSug = (nombre: string, conducta: string) => {
    if (valores.some((v) => v.nombre === nombre)) return;
    onChange([...valores, { nombre, conducta }]);
  };

  return (
    <div className="rounded-2xl border border-line bg-paper/40 p-5">
      <h3 className="font-display text-[15px] font-bold text-ink">
        Valores
        <span className="ml-2 text-[12px] font-normal text-muted">
          comportamientos no negociables, con conducta observable
        </span>
      </h3>
      <p className="mt-1 text-[13px] text-muted">
        Entre 3 y 6. Cada valor lleva una conducta observable (qué se ve cuando
        se vive).
      </p>

      {valores.length > 0 && (
        <div className="mt-4 space-y-3">
          {valores.map((v, i) => (
            <div
              key={i}
              className="flex flex-col gap-2 rounded-xl border border-line bg-white p-3 sm:flex-row"
            >
              <input
                value={v.nombre}
                onChange={(e) => set(i, { nombre: e.target.value })}
                placeholder="Valor"
                className="w-full rounded-lg border border-line bg-paper px-3 py-2 text-[14px] font-semibold text-ink outline-none focus:border-emerald-500 sm:w-48"
              />
              <textarea
                value={v.conducta}
                onChange={(e) => set(i, { conducta: e.target.value })}
                placeholder="Conducta observable…"
                rows={1}
                className="flex-1 resize-y rounded-lg border border-line bg-paper px-3 py-2 text-[14px] text-copy outline-none focus:border-emerald-500"
              />
              <button
                onClick={() => quitar(i)}
                className="self-start rounded-lg px-2 py-1 text-muted hover:text-rose-600"
                aria-label="Quitar valor"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      )}

      <p className="mt-5 text-[12px] font-semibold uppercase tracking-wide text-muted">
        Toca para agregar (te sugerimos la conducta)
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        {VALORES_SUGERIDOS.filter(
          ([nombre]) => !valores.some((v) => v.nombre === nombre),
        ).map(([nombre, conducta]) => (
          <button
            key={nombre}
            onClick={() => agregarSug(nombre, conducta)}
            className="rounded-full border border-line bg-white px-3 py-1 text-[13px] text-copy transition-colors hover:border-emerald-300 hover:bg-emerald-50"
          >
            {nombre}
          </button>
        ))}
        <button
          onClick={() => onChange([...valores, { nombre: "", conducta: "" }])}
          className="rounded-full border border-dashed border-line px-3 py-1 text-[13px] font-medium text-emerald-700 hover:bg-emerald-50"
        >
          + En blanco
        </button>
      </div>
    </div>
  );
}

// ── Puente a RR.HH. ──────────────────────────────────────────────────────────
function Puente({
  marco,
  setMarco,
}: {
  marco: Marco;
  setMarco: React.Dispatch<React.SetStateAction<Marco | null>>;
}) {
  const puente = marco.puenteRrhh;
  const setMapObj = (obj: string, patch: Partial<ItemPuente>) =>
    setMarco((m) => {
      if (!m) return m;
      const prev = m.puenteRrhh.map[obj] ?? ITEM_PUENTE_VACIO;
      return {
        ...m,
        puenteRrhh: {
          ...m.puenteRrhh,
          map: { ...m.puenteRrhh.map, [obj]: { ...prev, ...patch } },
        },
      };
    });
  // Capacidad escrita a mano, por objetivo (el objetivo es la clave).
  const [libreCap, setLibreCap] = useState<Record<string, string>>({});
  const setEvp = (evp: string) =>
    setMarco((m) => (m ? { ...m, puenteRrhh: { ...m.puenteRrhh, evp } } : m));
  const [ayudaEvp, setAyudaEvp] = useState(false);

  if (marco.objetivos.length === 0)
    return (
      <div className="rounded-2xl border border-amber-300 bg-amber-50/70 p-5 text-[13px] leading-relaxed text-amber-800">
        Primero define tus <strong>objetivos estratégicos</strong> (capa 4).
        Esta capa toma cada uno y te ayuda a bajarlo a las personas que
        necesitas.
      </div>
    );

  return (
    <>
      {marco.objetivos.map((obj, i) => {
        const it = puente.map[obj] ?? ITEM_PUENTE_VACIO;
        const agregarCap = (v: string) => {
          const t = v.trim();
          if (!t || it.caps.includes(t)) return;
          setMapObj(obj, { caps: [...it.caps, t] });
        };
        const quitarCap = (v: string) =>
          setMapObj(obj, { caps: it.caps.filter((x) => x !== v) });
        return (
          <div
            key={obj}
            className="rounded-2xl border border-line bg-paper/40 p-5"
          >
            <div className="flex items-start gap-2.5">
              <span className="flex h-6 w-6 flex-none items-center justify-center rounded-lg bg-navy-900 text-[12px] font-bold text-ondark">
                {i + 1}
              </span>
              <p className="font-display text-[15px] font-bold leading-snug text-ink">
                {obj}
              </p>
            </div>

            <p className="mt-4 flex items-baseline gap-2 text-[12px] font-semibold text-muted">
              ¿Qué capacidades o personas necesitas para cumplirlo?
              <span className="font-normal">puedes elegir varias</span>
              {it.caps.length > 0 && (
                <span className="ml-auto flex-none tabular-nums text-emerald-700">
                  {it.caps.length}
                </span>
              )}
            </p>

            {/* Elegidas: lista vertical, mismo formato que los demás campos */}
            {it.caps.length > 0 ? (
              <div className="mt-2 space-y-2">
                {it.caps.map((c) => (
                  <div
                    key={c}
                    className="flex items-center gap-2 rounded-lg bg-emerald-600 py-1.5 pl-3 pr-2"
                  >
                    <span className="min-w-0 flex-1 text-[13.5px] font-medium text-white">
                      {c}
                    </span>
                    <button
                      onClick={() => quitarCap(c)}
                      className="flex-none text-white/70 transition-colors hover:text-white"
                      aria-label={`Quitar ${c}`}
                    >
                      <svg
                        className="h-3.5 w-3.5"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={3}
                        strokeLinecap="round"
                        aria-hidden
                      >
                        <path d="M18 6 6 18M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-2 rounded-lg border border-dashed border-line px-3 py-2.5 text-[12.5px] text-muted">
                Aún no eliges capacidades. Toca una sugerencia o escribe la
                tuya.
              </p>
            )}

            {/* Catálogo: solo lo que aún no está elegido */}
            {RRHH_CAPS.some((c) => !it.caps.includes(c)) && (
              <>
                <p className="mt-3 text-[11px] font-semibold uppercase tracking-wide text-muted">
                  Sugerencias
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {RRHH_CAPS.filter((c) => !it.caps.includes(c)).map((cap) => (
                    <button
                      key={cap}
                      onClick={() => agregarCap(cap)}
                      className="inline-flex items-center gap-1 rounded-full border border-line bg-white px-3 py-1 text-[13px] text-copy transition-colors hover:border-emerald-300 hover:bg-emerald-50"
                    >
                      <svg
                        className="h-3 w-3 flex-none text-emerald-600"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={3}
                        strokeLinecap="round"
                        aria-hidden
                      >
                        <path d="M12 5v14M5 12h14" />
                      </svg>
                      {cap}
                    </button>
                  ))}
                </div>
              </>
            )}

            <div className="mt-3 flex gap-2">
              <input
                value={libreCap[obj] ?? ""}
                onChange={(e) =>
                  setLibreCap((s) => ({ ...s, [obj]: e.target.value }))
                }
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    agregarCap(libreCap[obj] ?? "");
                    setLibreCap((s) => ({ ...s, [obj]: "" }));
                  }
                }}
                placeholder="…o escribe una propia y presiona Enter"
                className="flex-1 rounded-xl border border-line bg-white px-4 py-2 text-[14px] text-ink outline-none focus:border-emerald-500"
              />
              <button
                onClick={() => {
                  agregarCap(libreCap[obj] ?? "");
                  setLibreCap((s) => ({ ...s, [obj]: "" }));
                }}
                disabled={!(libreCap[obj] ?? "").trim()}
                className="flex-none rounded-xl bg-emerald-600 px-4 py-2 text-[13px] font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-40"
              >
                Agregar
              </button>
            </div>

            <p className="mt-4 text-[12px] font-semibold text-muted">
              ¿A qué módulo de personas alimenta? (marca los que apliquen)
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {RRHH_AREAS.map((a) => {
                const on = it.areas.includes(a);
                return (
                  <button
                    key={a}
                    onClick={() =>
                      setMapObj(obj, {
                        areas: on
                          ? it.areas.filter((x) => x !== a)
                          : [...it.areas, a],
                      })
                    }
                    className={`rounded-full border px-3 py-1 text-[13px] transition-colors ${
                      on
                        ? "border-navy-900 bg-navy-900 text-ondark"
                        : "border-line bg-white text-copy hover:border-navy-700"
                    }`}
                  >
                    {a}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}

      <div className="rounded-2xl border border-line bg-paper/40 p-5">
        <h3 className="font-display text-[15px] font-bold text-ink">
          Propuesta de valor al empleado (EVP)
        </h3>
        <p className="mt-1 text-[13px] text-muted">
          Qué ofrece la empresa a cambio del talento que la estrategia necesita.
        </p>
        <textarea
          value={puente.evp}
          onChange={(e) => setEvp(e.target.value)}
          rows={2}
          placeholder="Ej: sueldo justo, desarrollo de carrera, buen ambiente…"
          className="mt-3 w-full resize-y rounded-xl border border-line bg-white px-4 py-2.5 text-[14px] text-ink outline-none focus:border-emerald-500"
        />
        <button
          onClick={() => setAyudaEvp((v) => !v)}
          className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-line bg-white px-3 py-1.5 text-[13px] font-semibold text-emerald-700 transition-colors hover:bg-emerald-50"
        >
          Ayúdame a construirla
          <span
            className={`text-[10px] transition-transform ${ayudaEvp ? "rotate-180" : ""}`}
          >
            ▾
          </span>
        </button>
        {ayudaEvp && (
          <div className="mt-3 rounded-xl border border-line bg-white p-3.5">
            <p className="text-[12px] font-semibold uppercase tracking-wide text-muted">
              Toca para agregar
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {OPCIONES["rrhh.evp"].map((o) => (
                <button
                  key={o}
                  onClick={() =>
                    setEvp(puente.evp ? `${puente.evp}, ${o.toLowerCase()}` : o)
                  }
                  className="rounded-full border border-line bg-white px-3 py-1 text-[13px] text-copy transition-colors hover:border-emerald-300 hover:bg-emerald-50"
                >
                  {o}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
