"use client";

import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { Logo } from "@/components/brand/Logo";
import { api } from "@/lib/api";
import { sesionActiva } from "@/lib/auth";
import {
  CAPAS,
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
interface PuenteRrhh {
  map: Record<string, { cap: string; areas: string[] }>;
  evp: string;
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

// Página libre (sin login): cada navegador tiene su propio borrador guardado en
// el backend, identificado por un token que vive en localStorage. Más adelante
// se "conecta" migrando este borrador al ClienteSuite real del cliente.
const CLAVE_TOKEN = "ppt_marco_token";
function obtenerToken(): string {
  let t = localStorage.getItem(CLAVE_TOKEN);
  if (!t) {
    t =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    localStorage.setItem(CLAVE_TOKEN, t);
  }
  return t;
}

// Capas "esenciales" vs "para profundizar" (como el HTML).
const ESENCIALES = new Set(["diag", "idmvv", "pv", "obj", "rrhh"]);

// Color de cada grupo del embudo (tomado del HTML).
const GRUPO_COLOR: Record<
  string,
  { box: string; borde: string; ft: string; fq: string; dot: string; label: string }
> = {
  inicio: {
    box: "bg-[#f2f4f9]",
    borde: "border-[#dde2ee]",
    ft: "text-navy-900",
    fq: "text-[#7a87a3]",
    dot: "bg-[#aab6cd]",
    label: "Punto de partida",
  },
  rumbo: {
    box: "bg-[#e9f8f1]",
    borde: "border-[#c5ead9]",
    ft: "text-emerald-700",
    fq: "text-[#3f9c82]",
    dot: "bg-emerald-500",
    label: "El rumbo",
  },
  ejecucion: {
    box: "bg-[#f1edfe]",
    borde: "border-[#ddd3fb]",
    ft: "text-[#5b46c9]",
    fq: "text-[#8a7fd0]",
    dot: "bg-[#8b5cf6]",
    label: "La ejecución",
  },
  control: {
    box: "bg-[#fff4e6]",
    borde: "border-[#f7dcb6]",
    ft: "text-[#9c6a12]",
    fq: "text-[#c79653]",
    dot: "bg-amber-500",
    label: "El control",
  },
  personas: {
    box: "bg-[#eaf1fe]",
    borde: "border-[#c9dcfb]",
    ft: "text-[#2f5fb0]",
    fq: "text-[#5f8ad0]",
    dot: "bg-[#3b82f6]",
    label: "Las personas",
  },
};
const LEYENDA = ["inicio", "rumbo", "ejecucion", "control", "personas"];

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
          (x) => x.cap.trim() !== "" || x.areas.length > 0,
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
        Cómo se encadena — el mismo ejemplo, capa por capa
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
  "proposito", "mision", "vision", "propuestaValor", "foda", "valores",
  "objetivos", "estrategias", "iniciativas", "kpis", "seguimiento", "puenteRrhh",
] as const;

export function MarcoEstrategico({
  embedded = false,
}: {
  embedded?: boolean;
} = {}) {
  // Inicializador perezoso (SSR-safe): en el servidor no hay localStorage.
  const [token] = useState<string | null>(() =>
    typeof window === "undefined" ? null : obtenerToken(),
  );
  // Embebido en la Suite: se identifica por el clienteSuiteId de la sesión (el
  // marco se guarda contra el ClienteSuite, no contra un token de navegador).
  const [clienteSuiteId] = useState<number | null>(() =>
    !embedded || typeof window === "undefined"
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

  // Carga: embebido → por clienteSuiteId (una sola llamada trae empresa +
  // marco); libre → por token de navegador.
  useEffect(() => {
    let vivo = true;
    if (embedded) {
      if (!clienteSuiteId) return; // sin sesión válida: lo maneja el render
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
          setMarco({
            ...VACIO,
            ...(limpio as Partial<Marco>),
            // Los datos de empresa vienen del ClienteSuite (no se editan aquí).
            empresa: {
              nombre: cs.empresa?.razonSocial ?? "",
              tamano: cs.empresa?.tamano ?? "",
              sector: cs.empresa?.sector ?? "",
              actividad: cs.empresa?.rubro ?? "",
            },
          });
        })
        .catch(() => {
          // No caemos a VACIO: un formulario vacío editable podría sobrescribir
          // el Marco real al guardar. Mostramos error + reintentar.
          if (vivo) setCargaError(true);
        });
      return () => {
        vivo = false;
      };
    }
    if (!token) return;
    api
      .get<Partial<Marco> | null>(`/marco-estrategico/libre/${token}`)
      .then((d) => {
        if (vivo)
          setMarco(
            d
              ? { ...VACIO, ...d, empresa: { ...VACIO.empresa, ...d.empresa } }
              : VACIO,
          );
      })
      .catch(() => {
        if (vivo) setMarco(VACIO);
      });
    return () => {
      vivo = false;
    };
  }, [embedded, clienteSuiteId, token, recarga]);

  // Autosave (debounce): embebido → PUT por clienteSuiteId; libre → por token.
  useEffect(() => {
    if (!marco) return;
    if (primera.current) {
      primera.current = false;
      return;
    }
    if (embedded ? !clienteSuiteId : !token) return;
    const t = setTimeout(() => {
      setGuardado(false);
      setGuardando(true);
      const req = embedded
        ? api.put(`/marco-estrategico/${clienteSuiteId}`, marco)
        : api.put(`/marco-estrategico/libre/${token}`, marco);
      req
        .then(() => {
          setGuardado(true);
          setGuardarError(false);
        })
        .catch(() => setGuardarError(true))
        .finally(() => setGuardando(false));
    }, 1000);
    return () => clearTimeout(t);
  }, [marco, embedded, clienteSuiteId, token]);

  const completas = useMemo(
    () => (marco ? CAPAS.filter((c) => capaLlena(c, marco)).length : 0),
    [marco],
  );

  if (embedded && !clienteSuiteId)
    return (
      <div className="py-24 text-center">
        <p className="text-sm text-rose-600">
          No pudimos identificar tu empresa. Vuelve a iniciar sesión.
        </p>
      </div>
    );

  if (embedded && cargaError && !marco)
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
                ? "No se pudo guardar — reintenta editando"
                : guardado
                  ? "Guardado ✓"
                  : ""}
          </p>
        )}
        {/* Hero */}
        <p className="dg-eyebrow text-emerald-600">La estrategia, paso a paso</p>
        <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          Marco Estratégico
        </h1>
        <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-copy">
          Responde tres preguntas: <strong>dónde estamos, a dónde queremos ir y
          cómo vamos a llegar</strong>. Se arma como un embudo: de lo más amplio y
          estable arriba a lo más concreto y medible abajo. <strong>Toca cada
          capa</strong> y se abrirá su menú aquí mismo para completarla.
        </p>

        {embedded && (marco.empresa.nombre || marco.empresa.sector) && (
          <p className="mt-3 text-[13.5px] font-semibold text-emerald-700">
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

        {/* Progreso + leyenda */}
        <div className="mt-8">
          <div className="flex items-center justify-between text-[13px]">
            <span className="font-semibold text-ink">Tu avance</span>
            <span className="text-muted">
              <strong className="text-ink">{completas}</strong> de {CAPAS.length}{" "}
              capas
            </span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-paper-2">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all"
              style={{ width: `${(completas / CAPAS.length) * 100}%` }}
            />
          </div>
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-[12px] font-semibold text-copy">
            {LEYENDA.map((g) => (
              <span key={g} className="inline-flex items-center gap-1.5">
                <span className={`h-2.5 w-2.5 rounded-full ${GRUPO_COLOR[g].dot}`} />
                {GRUPO_COLOR[g].label}
              </span>
            ))}
          </div>
        </div>

        {/* Embudo de capas */}
        <div className="mt-6 flex flex-col">
          {CAPAS.map((capa, i) => {
            const gc = GRUPO_COLOR[capa.grupo];
            const activa = i === abierta;
            const llena = capaLlena(capa, marco);
            const esencial = ESENCIALES.has(capa.key);
            const orientado = marco.empresa.nombre || marco.empresa.sector;
            return (
              <div key={capa.key} className="scroll-mt-20">
                <button
                  id={`capa-${capa.key}`}
                  onClick={() => (activa ? setAbierta(-1) : abrirCapa(i))}
                  className={`relative w-full scroll-mt-24 border px-5 py-4 text-center transition-all ${gc.box} ${gc.borde} ${
                    activa ? "rounded-t-2xl border-2 shadow-sm" : "rounded-2xl hover:shadow-sm"
                  }`}
                >
                  {llena && (
                    <span className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full border-2 border-paper bg-emerald-500 text-[12px] font-bold text-white">
                      ✓
                    </span>
                  )}
                  <div className={`font-display text-[17px] font-bold ${gc.ft}`}>
                    {capa.titulo}
                  </div>
                  <div className={`mt-0.5 text-[13px] ${gc.fq}`}>{capa.preg}</div>
                  <span
                    className={`mt-2 inline-block rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold ${
                      esencial
                        ? "bg-white/70 text-navy-800"
                        : "bg-white/50 text-muted"
                    }`}
                  >
                    {esencial ? "Esencial" : "Para profundizar"}
                  </span>
                </button>

                {activa && (
                  <div className="rounded-b-2xl border border-t-0 border-line bg-white px-5 pb-6 pt-2 sm:px-7">
                    {orientado && (
                      <p className="mt-4 rounded-lg bg-emerald-50 px-3 py-2 text-[12.5px] font-semibold text-emerald-700">
                        Ejemplos orientados a{" "}
                        {marco.empresa.nombre || "tu empresa"}
                        {marco.empresa.sector ? ` · ${marco.empresa.sector}` : ""}
                      </p>
                    )}
                    <Cadena capaKey={capa.key} />
                    <p className="mt-4 text-[14px] leading-relaxed text-copy">
                      {capa.intro}
                    </p>
                    {capa.vig && (
                      <p className="mt-3 rounded-xl border border-line bg-paper-2/60 px-3.5 py-2.5 text-[12.5px] leading-relaxed text-muted">
                        <strong className="text-ink">
                          Recomendación de vigencia.
                        </strong>{" "}
                        {capa.vig}
                      </p>
                    )}

                    <div className="mt-5 space-y-6">
                      <CapaCampos capa={capa} marco={marco} setMarco={setMarco} />
                    </div>

                    <div className="mt-6 flex items-center gap-3 border-t border-line pt-5">
                      <span className="text-[12px] text-muted">
                        {llena ? "Guardado ✓" : "Se guarda solo"}
                      </span>
                      <span className="flex-1" />
                      {i < CAPAS.length - 1 ? (
                        <button
                          onClick={() => abrirCapa(i + 1)}
                          className="rounded-xl bg-emerald-600 px-4 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-emerald-700"
                        >
                          Siguiente capa ↓
                        </button>
                      ) : (
                        <button
                          onClick={() => setModo("resumen")}
                          className="rounded-xl bg-navy-900 px-4 py-2 text-[13px] font-semibold text-ondark transition-colors hover:bg-navy-800"
                        >
                          Ver mi Marco completo →
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {i < CAPAS.length - 1 && (
                  <div className="py-2 text-center text-[16px] leading-none text-muted">
                    ↓
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-8 text-center">
          <button
            onClick={() => setModo("resumen")}
            className="rounded-xl bg-navy-900 px-6 py-3 text-sm font-semibold text-ondark transition-colors hover:bg-navy-800"
          >
            Ver mi Marco completo →
          </button>
        </div>
      </div>
    </main>
  );
}

// ── Validadores en vivo por campo (paridad con el HTML) ──────────────────────
const STOP_WORDS = new Set([
  "para", "pymes", "nuestra", "nuestro", "nuestros", "nuestras", "clientes",
  "cliente", "empresa", "empresas", "servicio", "servicios", "ofrecemos",
  "entregamos", "brindamos", "todos", "todas", "mejor", "calidad", "forma",
  "manera", "personas", "producto", "productos", "negocio", "trabajo",
]);
function norm(s: string) {
  return (s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}
function tokens(s: string) {
  return norm(s)
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 5 && !STOP_WORDS.has(w));
}
function comparterPalabra(a: string, b: string) {
  const A = new Set(tokens(a));
  return tokens(b).some((w) => A.has(w));
}
// Palabras clave por sector (del HTML), para marcar/ordenar "para tu rubro".
const SECTORS_KW: Record<string, string[]> = {
  "Comercio / Retail": ["retail", "comercio", "consumo"],
  "Alimentos / Gastronomía": ["alimentos", "gastronomía", "consumo"],
  "Producción / Manufactura": ["producción", "industrial"],
  Construcción: ["construcción"],
  "Logística / Transporte": ["logística", "transporte"],
  "Servicios profesionales": ["servicios profesionales", "servicios", "técnicos"],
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
  margen: ["margen", "costo", "rentab", "merma", "flujo de caja", "cobranza", "precio"],
  clientes: ["cliente", "satisfaccion", "nps", "fideliz", "reclamo", "devolucion", "retencion", "experiencia"],
  personas: ["rotacion", "personal", "talento", "capacit", "equipo", "clima", "liderazgo", "ausentismo"],
  procesos: ["proceso", "entrega", "digitaliz", "estandariz", "productividad", "inventario", "automatiz"],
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
  return Object.keys(TOPICS).filter((k) => TOPICS[k].some((w) => t.includes(w)));
}

// Devuelve un mensaje de advertencia para el campo, o null si está bien/vacío.
function validarCampo(campo: string, m: Marco): string | null {
  const act = m.empresa.actividad;
  const conNegocio = (v: string) =>
    !act || comparterPalabra(v, act) || comparterPalabra(v, m.empresa.sector);
  if (campo === "mision") {
    const v = m.mision;
    if (!v.trim()) return null;
    if (!/(cliente|para |familia|empresa|persona|pyme|hogar|comunidad|usuario|barrio|paciente|alumno)/.test(norm(v)))
      return "¿Para quién? Tu misión debería decir a quién sirves (clientes, familias, empresas…).";
    if (v.trim().split(/\s+/).length < 6)
      return "Muy corta. Suma qué haces, para quién y qué te distingue.";
    if (!conNegocio(v))
      return "Ojo: tu misión no menciona nada de lo que hace la empresa. ¿Coincide con tu negocio?";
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
      return "Tu propuesta no se conecta con lo que hace la empresa. ¿Coincide?";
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
    if (!m.objetivos.length) return null;
    const ot = new Set<string>();
    m.objetivos.forEach((o) => topicsOf(o).forEach((t) => ot.add(t)));
    const kt = new Set<string>();
    m.kpis.forEach((k) => topicsOf(k).forEach((t) => kt.add(t)));
    const falta = [...ot].filter((t) => !kt.has(t));
    if (falta.length)
      return `Tienes un objetivo de ${TOPIC_LABEL[falta[0]]} pero ningún indicador que lo mida. Te sugerimos: "${TOPIC_KPI[falta[0]]}".`;
    return null;
  }
  if (campo === "estr") {
    if (!m.estrategias.length) return null;
    if (!m.objetivos.length)
      return "Marcaste estrategias, pero aún no defines objetivos. La estrategia es el camino hacia un objetivo — define primero a dónde vas.";
    return null;
  }
  return null;
}

// Chips de palabras para armar la frase (modo "construir").
const PALABRAS: Record<string, [string, string[]][]> = {
  proposito: [
    ["Para empezar", ["Existimos para", "Ayudar a", "Hacer que", "Que cada", "Mejorar la vida de", "Cuidar a", "Impulsar a", "Facilitar", "Acompañar a", "Conectar a"]],
  ],
  mision: [
    ["Verbos (en presente)", ["Ofrecemos", "Entregamos", "Brindamos", "Fabricamos", "Producimos", "Comercializamos", "Diseñamos", "Vendemos", "Distribuimos", "Elaboramos", "Reparamos", "Creamos", "Acompañamos a", "Resolvemos", "Asesoramos a"]],
    ["¿Para quién?", ["a las familias de nuestra comuna", "a las pymes de la región", "a empresas de todos los tamaños", "a nuestros clientes", "a hogares y oficinas", "a la industria local", "al comercio y al retail", "a personas y organizaciones"]],
    ["¿Qué nos diferencia?", ["con un trato cercano y humano", "cumpliendo siempre los plazos", "con la mejor calidad del rubro", "a un precio justo", "con rapidez y flexibilidad", "con soluciones a la medida", "en un lenguaje simple y claro", "con la entrega más rápida del mercado"]],
  ],
  vision: [
    ["Verbo (a futuro)", ["Ser el referente en", "Liderar", "Convertirnos en", "Posicionarnos como", "Consolidarnos como", "Ser reconocidos como", "Duplicar", "Expandirnos a"]],
    ["Ámbito (dónde)", ["en nuestra comuna", "en la Región Metropolitana", "en la zona centro", "en la zona sur", "a nivel nacional", "en nuestro rubro", "en el sur de Santiago"]],
    ["Logro concreto", ["con 3 locales operando", "duplicando nuestras ventas", "siendo el mejor lugar para trabajar del rubro", "con la mejor reputación del sector", "con presencia en todo Chile"]],
    ["Horizonte (cuándo)", ["hacia 2028", "hacia 2030", "en los próximos 5 años", "antes de 2032"]],
  ],
  pv: [
    ["Para empezar", ["Entregamos", "Somos la opción que", "A diferencia de la competencia", "Lo que nos hace únicos es", "Elegirnos significa", "Nadie más te da"]],
    ["El beneficio que das", ["ahorras tiempo", "ahorras dinero", "te evitas problemas", "tienes todo en un solo lugar", "recibes atención personal", "tienes la mejor calidad", "tienes tranquilidad"]],
    ["Diferenciadores", ["más rápido", "más cercano", "más confiable", "a tu medida", "sin sorpresas", "a un precio justo", "sin letra chica", "con garantía"]],
  ],
};

// ── Vista de resumen (declaración del Marco) ─────────────────────────────────
function alertasCoherencia(m: Marco): string[] {
  const out: string[] = [];
  if (!m.mision.trim()) out.push("Falta la misión: define qué hace la empresa hoy.");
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

function marcoATexto(m: Marco): string {
  const lista = (arr: string[]) =>
    arr.length ? arr.map((x) => `• ${x}`).join("\n") : "—";
  const val = m.valores.filter((v) => v.nombre.trim());
  let t = `MARCO ESTRATÉGICO\n${"=".repeat(40)}\n\n`;
  t += `EMPRESA: ${m.empresa.nombre || "—"}\nSector: ${m.empresa.sector || "—"}  ·  Tamaño: ${m.empresa.tamano || "—"}\nA qué se dedica: ${m.empresa.actividad || "—"}\n\n`;
  t += `1. DIAGNÓSTICO (FODA)\nFortalezas:\n${lista(m.foda.fortalezas)}\nOportunidades:\n${lista(m.foda.oportunidades)}\nDebilidades:\n${lista(m.foda.debilidades)}\nAmenazas:\n${lista(m.foda.amenazas)}\nMayor desafío: ${m.foda.desafio || "—"}\n\n`;
  t += `2. IDENTIDAD\nPropósito: ${m.proposito || "—"}\nMisión: ${m.mision || "—"}\nVisión: ${m.vision || "—"}\nValores:\n${val.length ? val.map((v) => `• ${v.nombre}: ${v.conducta || "—"}`).join("\n") : "—"}\n\n`;
  t += `3. PROPUESTA DE VALOR\n${m.propuestaValor || "—"}\n\n`;
  t += `4. OBJETIVOS\n${lista(m.objetivos)}\n\n5. ESTRATEGIAS\n${lista(m.estrategias)}\n\n6. INICIATIVAS\n${lista(m.iniciativas)}\n\n7. INDICADORES (KPIs)\n${lista(m.kpis)}\n\n8. SEGUIMIENTO\n${lista(m.seguimiento)}\n\n`;
  t += `9. DE LA ESTRATEGIA A LAS PERSONAS\n`;
  t += m.objetivos.length
    ? m.objetivos
        .map((o) => {
          const it = m.puenteRrhh.map[o] ?? { cap: "", areas: [] };
          return `• ${o}${it.areas.length ? ` → ${it.areas.join(", ")}` : ""}\n  ${it.cap || "—"}`;
        })
        .join("\n")
    : "—";
  t += `\n\nEVP: ${m.puenteRrhh.evp || "—"}\n`;
  return t;
}

function descargarArchivo(nombre: string, contenido: string, tipo: string) {
  const blob = new Blob([contenido], { type: tipo });
  descargarBlob(nombre, blob);
}

function descargarBlob(nombre: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nombre;
  a.click();
  URL.revokeObjectURL(url);
}

// Exportación a Word (.docx) del marco — pedida en el Alcance ("Word/PDF").
// docx se carga con import dinámico para no pesar en el bundle inicial.
async function descargarWord(m: Marco, nombreArchivo: string) {
  const { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType } =
    await import("docx");

  const val = m.valores.filter((v) => v.nombre.trim());
  const H = (text: string) =>
    new Paragraph({
      text,
      heading: HeadingLevel.HEADING_2,
      spacing: { before: 240, after: 80 },
    });
  const P = (text: string) => new Paragraph({ text: text || "—" });
  const label = (text: string) =>
    new Paragraph({ children: [new TextRun({ text, bold: true })] });
  const B = (arr: string[]) =>
    arr.length
      ? arr.map((x) => new Paragraph({ text: x, bullet: { level: 0 } }))
      : [P("—")];

  const children = [
    new Paragraph({
      text: "Marco Estratégico",
      heading: HeadingLevel.TITLE,
      alignment: AlignmentType.CENTER,
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [new TextRun({ text: m.empresa.nombre || "—", bold: true })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      text: `${m.empresa.sector || "—"} · ${m.empresa.tamano || "—"}`,
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      text: `A qué se dedica: ${m.empresa.actividad || "—"}`,
    }),
    H("1. Diagnóstico (FODA)"),
    label("Fortalezas"),
    ...B(m.foda.fortalezas),
    label("Oportunidades"),
    ...B(m.foda.oportunidades),
    label("Debilidades"),
    ...B(m.foda.debilidades),
    label("Amenazas"),
    ...B(m.foda.amenazas),
    P(`Mayor desafío: ${m.foda.desafio || "—"}`),
    H("2. Identidad"),
    P(`Propósito: ${m.proposito || "—"}`),
    P(`Misión: ${m.mision || "—"}`),
    P(`Visión: ${m.vision || "—"}`),
    label("Valores"),
    ...(val.length
      ? val.map(
          (v) =>
            new Paragraph({
              text: `${v.nombre}: ${v.conducta || "—"}`,
              bullet: { level: 0 },
            }),
        )
      : [P("—")]),
    H("3. Propuesta de valor"),
    P(m.propuestaValor || "—"),
    H("4. Objetivos"),
    ...B(m.objetivos),
    H("5. Estrategias"),
    ...B(m.estrategias),
    H("6. Iniciativas"),
    ...B(m.iniciativas),
    H("7. Indicadores (KPIs)"),
    ...B(m.kpis),
    H("8. Seguimiento"),
    ...B(m.seguimiento),
    H("9. De la estrategia a las personas"),
    ...(m.objetivos.length
      ? m.objetivos.map((o) => {
          const it = m.puenteRrhh.map[o] ?? { cap: "", areas: [] };
          return new Paragraph({
            text: `${o}${it.areas.length ? ` → ${it.areas.join(", ")}` : ""} — ${it.cap || "—"}`,
            bullet: { level: 0 },
          });
        })
      : [P("—")]),
    P(`EVP: ${m.puenteRrhh.evp || "—"}`),
  ];

  const doc = new Document({ sections: [{ children }] });
  const blob = await Packer.toBlob(doc);
  descargarBlob(`${nombreArchivo}.docx`, blob);
}

function TituloBloque({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2.5 text-[12px] font-bold uppercase tracking-[0.1em] text-emerald-700">
      <span className="h-0.5 w-4 bg-emerald-500" />
      {children}
    </div>
  );
}
function Vacio() {
  return <span className="text-[14px] italic text-muted">Por definir</span>;
}
function BloqueTexto({
  titulo,
  valor,
  big,
}: {
  titulo: string;
  valor: string;
  big?: boolean;
}) {
  return (
    <div className="mt-6">
      <TituloBloque>{titulo}</TituloBloque>
      <p
        className={`mt-1.5 whitespace-pre-line leading-relaxed ${
          big
            ? "font-display text-[19px] font-semibold text-navy-900"
            : "text-[15px] text-ink"
        }`}
      >
        {valor.trim() ? valor : <Vacio />}
      </p>
    </div>
  );
}
function BloqueLista({ titulo, items }: { titulo: string; items: string[] }) {
  return (
    <div className="mt-6">
      <TituloBloque>{titulo}</TituloBloque>
      {items.length ? (
        <ul className="mt-2 space-y-1.5">
          {items.map((it, i) => (
            <li key={i} className="flex gap-2 text-[15px] leading-relaxed text-ink">
              <span className="mt-1.5 h-1.5 w-1.5 flex-none rounded-full bg-emerald-500" />
              {it}
            </li>
          ))}
        </ul>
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
  const [revisando, setRevisando] = useState(false);
  const [review, setReview] = useState<string | null>(null);
  const alerts = alertasCoherencia(marco);
  const valores = marco.valores.filter((v) => v.nombre.trim());
  const nombreArchivo =
    (marco.empresa.nombre || "Marco_Estrategico")
      .replace(/[^a-zA-Z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "") || "Marco_Estrategico";

  const revisarIA = async () => {
    setRevisando(true);
    try {
      const r = await api.post<{ review: string }>(
        "/marco-estrategico/revisar-ia",
        marco,
      );
      setReview(r.review);
    } catch {
      setReview("No pudimos hacer la revisión ahora. Intenta más tarde.");
    } finally {
      setRevisando(false);
    }
  };

  const foda = marco.foda;
  const cuadrante = (titulo: string, color: string, items: string[]) => (
    <div>
      <p className={`text-[13px] font-bold ${color}`}>{titulo}</p>
      {items.length ? (
        <ul className="mt-1 space-y-1 text-[14px] text-ink">
          {items.map((it, i) => (
            <li key={i}>{it}</li>
          ))}
        </ul>
      ) : (
        <p className="mt-1">
          <Vacio />
        </p>
      )}
    </div>
  );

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
            <p className="text-[13px] font-semibold text-ink">Tu Marco completo</p>
          ) : (
            <Logo variant="light" height={30} />
          )}
          <div className="flex flex-wrap gap-2">
            <button onClick={onVolver} className={btnOutline}>
              ← Volver a editar
            </button>
            <button
              onClick={() =>
                descargarArchivo(
                  `${nombreArchivo}.txt`,
                  marcoATexto(marco),
                  "text/plain;charset=utf-8",
                )
              }
              className={btnOutline}
            >
              Descargar (.txt)
            </button>
            <button
              onClick={() => void descargarWord(marco, nombreArchivo)}
              className={btnOutline}
            >
              Descargar (Word)
            </button>
            <button
              onClick={() =>
                descargarArchivo(
                  `${nombreArchivo}.json`,
                  JSON.stringify(marco, null, 2),
                  "application/json",
                )
              }
              className={btnOutline}
            >
              Datos (.json)
            </button>
            <button onClick={() => window.print()} className={btnPrimary}>
              Imprimir / PDF
            </button>
          </div>
        </div>
      </header>

      <div className="dg-shell py-10">
        <article className="rounded-2xl border border-line bg-white p-6 shadow-sm sm:p-9">
          <p className="dg-eyebrow text-emerald-600">Marco Estratégico</p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink">
            {marco.empresa.nombre || "Mi Compañía"}
          </h1>
          {(marco.empresa.sector || marco.empresa.tamano) && (
            <p className="mt-1 text-[13px] text-muted">
              {[marco.empresa.sector, marco.empresa.tamano]
                .filter(Boolean)
                .join(" · ")}
            </p>
          )}

          {/* Revisión de coherencia */}
          <section className="mt-6 rounded-xl border border-line bg-paper/50 p-5">
            <TituloBloque>Revisión de coherencia</TituloBloque>
            <ul className="mt-2.5 space-y-1.5 text-[13.5px] leading-relaxed">
              {alerts.length ? (
                alerts.map((a, i) => (
                  <li key={i} className="text-amber-700">
                    {a}
                  </li>
                ))
              ) : (
                <li className="text-emerald-700">
                  ✓ Todo se ve coherente y completo.
                </li>
              )}
            </ul>
            <div className="mt-4">
              <button
                onClick={revisarIA}
                disabled={revisando}
                className="rounded-xl border border-navy-700 px-4 py-2 text-[13px] font-semibold text-navy-800 transition-colors hover:bg-navy-900 hover:text-ondark disabled:opacity-50"
              >
                {revisando
                  ? "Revisando…"
                  : "Revisar coherencia con IA (avanzado)"}
              </button>
              {review && (
                <p className="mt-3 whitespace-pre-line rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5 text-[13.5px] leading-relaxed text-copy">
                  {review}
                </p>
              )}
            </div>
          </section>

          {marco.empresa.actividad && (
            <BloqueTexto titulo="A qué se dedica" valor={marco.empresa.actividad} />
          )}

          <div className="mt-6">
            <TituloBloque>Diagnóstico (FODA)</TituloBloque>
            <div className="mt-2 grid gap-4 sm:grid-cols-2">
              {cuadrante("Fortalezas", "text-emerald-700", foda.fortalezas)}
              {cuadrante("Oportunidades", "text-blue-600", foda.oportunidades)}
              {cuadrante("Debilidades", "text-amber-600", foda.debilidades)}
              {cuadrante("Amenazas", "text-rose-600", foda.amenazas)}
            </div>
            {foda.desafio.trim() && (
              <p className="mt-3 text-[15px] text-ink">
                <strong>Mayor desafío:</strong> {foda.desafio}
              </p>
            )}
          </div>

          <BloqueTexto titulo="Propósito" valor={marco.proposito} big />
          <div className="grid gap-x-8 sm:grid-cols-2">
            <BloqueTexto titulo="Misión" valor={marco.mision} />
            <BloqueTexto titulo="Visión" valor={marco.vision} />
          </div>

          <div className="mt-6">
            <TituloBloque>Valores y conductas</TituloBloque>
            {valores.length ? (
              <ul className="mt-2 space-y-2">
                {valores.map((v, i) => (
                  <li key={i} className="text-[15px] leading-relaxed">
                    <strong className="text-ink">{v.nombre}</strong>
                    <br />
                    <span className="text-[14px] text-muted">
                      {v.conducta.trim() || "— sin conducta —"}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1.5">
                <Vacio />
              </p>
            )}
          </div>

          <BloqueTexto titulo="Propuesta de valor" valor={marco.propuestaValor} big />
          <BloqueLista titulo="Objetivos estratégicos" items={marco.objetivos} />
          <BloqueLista titulo="Estrategias" items={marco.estrategias} />
          <BloqueLista titulo="Iniciativas y planes" items={marco.iniciativas} />
          <BloqueLista titulo="Indicadores (KPIs)" items={marco.kpis} />
          <BloqueLista titulo="Seguimiento y ajuste" items={marco.seguimiento} />

          <div className="mt-6">
            <TituloBloque>De la estrategia a las personas (RR.HH.)</TituloBloque>
            {marco.objetivos.length ? (
              <ul className="mt-2 space-y-2.5">
                {marco.objetivos.map((o, i) => {
                  const it = marco.puenteRrhh.map[o] ?? { cap: "", areas: [] };
                  return (
                    <li key={i} className="text-[15px] leading-relaxed">
                      <strong className="text-ink">{o}</strong>
                      {it.areas.length > 0 && (
                        <span className="text-[13px] text-blue-600">
                          {" "}
                          → {it.areas.join(", ")}
                        </span>
                      )}
                      <br />
                      <span className="text-[14px] text-muted">
                        {it.cap.trim() || "— capacidades por definir —"}
                      </span>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-1.5">
                <Vacio />
              </p>
            )}
          </div>

          <BloqueTexto
            titulo="Propuesta de valor al empleado (EVP)"
            valor={marco.puenteRrhh.evp}
          />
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
  onChange,
}: {
  label: string;
  sub?: string;
  guia?: string;
  opciones: string[];
  seleccion: string[];
  validacion?: string | null;
  onChange: (v: string[]) => void;
}) {
  const [libre, setLibre] = useState("");
  const [ayuda, setAyuda] = useState(false);
  const [busca, setBusca] = useState("");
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
  const disponibles = opciones.filter((o) => !seleccion.includes(o));
  const disponiblesFiltrados = disponibles.filter(
    (o) => !busca.trim() || o.toLowerCase().includes(busca.trim().toLowerCase()),
  );
  const tieneAyuda = !!guia || disponibles.length > 0;

  return (
    <div className="rounded-2xl border border-line bg-paper/40 p-5">
      <h3 className="font-display text-[15px] font-bold text-ink">
        {label}
        {sub && <span className="ml-2 text-[12px] font-normal text-muted">{sub}</span>}
      </h3>

      {seleccion.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {seleccion.map((s) => (
            <span
              key={s}
              className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500 px-3 py-1 text-[13px] font-medium text-white"
            >
              {s}
              <button
                onClick={() => quitar(s)}
                className="text-white/80 hover:text-white"
                aria-label="Quitar"
              >
                ✕
              </button>
            </span>
          ))}
        </div>
      )}

      <div className="mt-4 flex gap-2">
        <input
          value={libre}
          onChange={(e) => setLibre(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              agregar();
            }
          }}
          placeholder="Escribe uno propio y presiona Enter"
          className="flex-1 rounded-xl border border-line bg-white px-4 py-2 text-[14px] text-ink outline-none focus:border-emerald-500"
        />
        <button
          onClick={agregar}
          className="rounded-xl border border-line bg-white px-4 py-2 text-[13px] font-semibold text-ink transition-colors hover:bg-paper-2"
        >
          Agregar
        </button>
      </div>

      {validacion ? (
        <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[12.5px] leading-relaxed text-amber-800">
          {validacion}
        </p>
      ) : seleccion.length > 0 ? (
        <p className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-[12.5px] text-emerald-700">
          Se ve bien.
        </p>
      ) : null}

      {tieneAyuda && (
        <>
          <button
            onClick={() => setAyuda((v) => !v)}
            className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-line bg-white px-3 py-1.5 text-[13px] font-semibold text-emerald-700 transition-colors hover:bg-emerald-50"
          >
            Ayúdame a construirla
            <span
              className={`text-[10px] transition-transform ${ayuda ? "rotate-180" : ""}`}
            >
              ▾
            </span>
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
                    {disponiblesFiltrados.map((o) => (
                      <button
                        key={o}
                        onClick={() => toggle(o)}
                        className="rounded-full border border-line bg-white px-3 py-1 text-[13px] text-copy transition-colors hover:border-emerald-300 hover:bg-emerald-50"
                      >
                        {o}
                      </button>
                    ))}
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
  return (
    <div className="rounded-2xl border border-line bg-paper/40 p-5">
      <h3 className="font-display text-[15px] font-bold text-ink">
        {label}
        {sub && <span className="ml-2 text-[12px] font-normal text-muted">{sub}</span>}
      </h3>
      <textarea
        value={valor}
        onChange={(e) => onChange(e.target.value)}
        rows={3}
        placeholder="Escríbelo aquí, o toca “Ayúdame a construirla” para ver fórmula y ejemplos."
        className="mt-3 w-full resize-y rounded-xl border border-line bg-white px-4 py-2.5 text-[14px] leading-relaxed text-ink outline-none focus:border-emerald-500"
      />
      {validacion ? (
        <p className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[12.5px] leading-relaxed text-amber-800">
          {validacion}
        </p>
      ) : valor.trim() ? (
        <p className="mt-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-[12.5px] text-emerald-700">
          Se ve bien.
        </p>
      ) : null}
      {tieneAyuda && (
        <>
          <button
            onClick={() => setAyuda((v) => !v)}
            className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-line bg-white px-3 py-1.5 text-[13px] font-semibold text-emerald-700 transition-colors hover:bg-emerald-50"
          >
            Ayúdame a construirla
            <span
              className={`text-[10px] transition-transform ${ayuda ? "rotate-180" : ""}`}
            >
              ▾
            </span>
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
                  <p className="text-[12px] font-semibold text-muted">{titulo}</p>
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
                            match ? "border-emerald-300" : "border-line hover:border-emerald-300"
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
        Entre 3 y 6. Cada valor lleva una conducta observable (qué se ve cuando se
        vive).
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
  const setMapObj = (
    obj: string,
    patch: Partial<{ cap: string; areas: string[] }>,
  ) =>
    setMarco((m) => {
      if (!m) return m;
      const prev = m.puenteRrhh.map[obj] ?? { cap: "", areas: [] };
      return {
        ...m,
        puenteRrhh: {
          ...m.puenteRrhh,
          map: { ...m.puenteRrhh.map, [obj]: { ...prev, ...patch } },
        },
      };
    });
  const setEvp = (evp: string) =>
    setMarco((m) => (m ? { ...m, puenteRrhh: { ...m.puenteRrhh, evp } } : m));
  const [ayudaEvp, setAyudaEvp] = useState(false);

  if (marco.objetivos.length === 0)
    return (
      <div className="rounded-2xl border border-amber-300 bg-amber-50/70 p-5 text-[13px] leading-relaxed text-amber-800">
        Primero define tus <strong>objetivos estratégicos</strong> (capa 4). Esta
        capa toma cada uno y te ayuda a bajarlo a las personas que necesitas.
      </div>
    );

  return (
    <>
      {marco.objetivos.map((obj, i) => {
        const it = puente.map[obj] ?? { cap: "", areas: [] };
        return (
          <div key={obj} className="rounded-2xl border border-line bg-paper/40 p-5">
            <div className="flex items-start gap-2.5">
              <span className="flex h-6 w-6 flex-none items-center justify-center rounded-lg bg-navy-900 text-[12px] font-bold text-ondark">
                {i + 1}
              </span>
              <p className="font-display text-[15px] font-bold leading-snug text-ink">
                {obj}
              </p>
            </div>

            <p className="mt-4 text-[12px] font-semibold text-muted">
              ¿Qué capacidad o personas necesitas para cumplirlo?
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {RRHH_CAPS.map((cap) => (
                <button
                  key={cap}
                  onClick={() => setMapObj(obj, { cap })}
                  className={`rounded-full border px-3 py-1 text-[13px] transition-colors ${
                    it.cap === cap
                      ? "border-emerald-500 bg-emerald-500 text-white"
                      : "border-line bg-white text-copy hover:border-emerald-300 hover:bg-emerald-50"
                  }`}
                >
                  {cap}
                </button>
              ))}
            </div>
            <input
              value={it.cap}
              onChange={(e) => setMapObj(obj, { cap: e.target.value })}
              placeholder="…o escríbelo a tu manera"
              className="mt-3 w-full rounded-xl border border-line bg-white px-4 py-2 text-[14px] text-ink outline-none focus:border-emerald-500"
            />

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
