"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import {
  areasServicio,
  industriasServicio,
  regiones,
  SECTOR_SERVICIOS,
  sectores,
  tamanos,
} from "@/lib/catalogos";
import { VERSION_POLITICA } from "@/lib/privacidad";
import type { CreateEmpresaInput, Diagnostico, Empresa } from "@/types";

// Sentinela del select para activar el campo "escribir a mano".
const OTRO = "__OTRO__";

// Opciones FIJAS de los selects. Sin el centinela "Otro"/"Otra": lo agrega
// SelectConOtro por su cuenta. Un valor escrito en "Otro" se guarda en la
// empresa (lo ve el admin y la propia empresa), pero NO se agrega a esta lista
// ni se comparte con otras empresas en el formulario.
const sinOtro = (arr: string[]) =>
  arr.filter((x) => x !== "Otro" && x !== "Otra");
const OPCIONES_FIJAS = {
  SECTOR: sinOtro(sectores),
  AREA_SERVICIO: sinOtro(areasServicio),
  INDUSTRIA: sinOtro(industriasServicio),
};

interface FormState {
  razonSocial: string;
  rut: string;
  region: string;
  tamano: string;
  nTrabajadores: string;
  sector: string;
  areaServicio: string; // solo si sector === "Servicios"
  industriaCliente: string; // solo si sector === "Servicios", opcional
  rubro: string;
  contacto: string;
  correo: string;
  telefono: string; // capturado pero aún no se envía (falta columna en Empresa)
}

const vacio: FormState = {
  razonSocial: "",
  rut: "",
  region: "",
  tamano: "",
  nTrabajadores: "",
  sector: "",
  areaServicio: "",
  industriaCliente: "",
  rubro: "",
  contacto: "",
  correo: "",
  telefono: "",
};

type Errores = Partial<Record<keyof FormState, string>>;

/**
 * Valida un RUT chileno: formato (7-8 dígitos + dígito verificador) y el DV
 * calculado por módulo 11. Acepta con o sin puntos/guion.
 */
function rutValido(rut: string): boolean {
  const limpio = rut.replace(/[.\-\s]/g, "").toUpperCase();
  if (!/^\d{7,8}[0-9K]$/.test(limpio)) return false;
  const cuerpo = limpio.slice(0, -1);
  const dv = limpio.slice(-1);
  let suma = 0;
  let mult = 2;
  for (let i = cuerpo.length - 1; i >= 0; i--) {
    suma += Number(cuerpo[i]) * mult;
    mult = mult === 7 ? 2 : mult + 1;
  }
  const resto = 11 - (suma % 11);
  const dvEsperado = resto === 11 ? "0" : resto === 10 ? "K" : String(resto);
  return dv === dvEsperado;
}

function validar(f: FormState): Errores {
  const e: Errores = {};
  if (!f.razonSocial.trim()) e.razonSocial = "Ingresa el nombre o razón social.";
  if (!f.rut.trim()) e.rut = "Ingresa el RUT de la empresa.";
  else if (!rutValido(f.rut))
    e.rut = "Revisa el RUT: el número o el dígito verificador no calzan.";
  if (!f.region) e.region = "Selecciona una región.";
  const n = Number(f.nTrabajadores);
  if (!f.nTrabajadores.trim() || !Number.isInteger(n) || n < 1)
    e.nTrabajadores = "Indica cuántas personas trabajan.";
  if (!f.sector) e.sector = "Selecciona un sector.";
  if (f.sector === SECTOR_SERVICIOS && !f.areaServicio)
    e.areaServicio = "Selecciona el área del servicio.";
  if (!f.rubro.trim()) e.rubro = "Describe el rubro.";
  if (!f.contacto.trim()) e.contacto = "Ingresa el nombre de contacto.";
  // El TLD debe ser solo letras (2+), igual que el @IsEmail() del backend: así
  // "algo@algo.algo2" se rechaza acá y no llega a un 400 del servidor.
  if (!f.correo.trim()) e.correo = "Ingresa un correo.";
  else if (!/^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(f.correo.trim()))
    e.correo = "Revisa el formato del correo.";
  // Teléfono opcional: 8 a 12 dígitos (fijo o móvil chileno, con o sin +56).
  if (f.telefono.trim()) {
    const digitos = f.telefono.replace(/[^0-9]/g, "");
    if (digitos.length < 8 || digitos.length > 12)
      e.telefono = "Revisa el formato del teléfono.";
  }
  return e;
}

/** Deriva el tramo/tamaño de la empresa a partir del número de trabajadores. */
function tamanoFromN(nStr: string): string {
  const n = Number(nStr);
  if (!nStr || !Number.isFinite(n) || n < 1) return "";
  if (n <= 9) return "Microempresa";
  if (n <= 49) return "Pequeña";
  if (n <= 199) return "Mediana";
  return "Grande";
}

function rangoTamano(valor: string): string {
  return tamanos.find((t) => t.valor === valor)?.rango ?? "";
}

export function FormularioEmpresa() {
  const router = useRouter();
  const [form, setForm] = useState<FormState>(vacio);
  const [errores, setErrores] = useState<Errores>({});
  const [acepto, setAcepto] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [errorEnvio, setErrorEnvio] = useState<string | null>(null);
  // El backend responde 409 si el RUT es de una empresa que ya tiene cuenta:
  // ese caso se resuelve iniciando sesión, así que va con link en vez de solo
  // el texto de error.
  const [yaTieneCuenta, setYaTieneCuenta] = useState(false);

  function set<K extends keyof FormState>(campo: K, valor: string) {
    setForm((f) => ({ ...f, [campo]: valor }));
    if (errores[campo]) setErrores((e) => ({ ...e, [campo]: undefined }));
  }

  async function onSubmit(ev: React.FormEvent) {
    ev.preventDefault();
    setErrorEnvio(null);
    const e = validar(form);
    setErrores(e);
    if (Object.keys(e).length > 0) return;
    if (!acepto) return; // el botón ya está bloqueado, pero validamos por si acaso

    // Los opcionales (telefono, y —solo si sector=Servicios— areaServicio e
    // industriaCliente) se envían únicamente si tienen valor; el backend los
    // acepta como columnas nullable de Empresa.
    const esServicios = form.sector === SECTOR_SERVICIOS;
    const payload: CreateEmpresaInput = {
      razonSocial: form.razonSocial.trim(),
      rut: form.rut.trim(),
      region: form.region,
      tamano: form.tamano,
      sector: form.sector,
      rubro: form.rubro.trim(),
      nTrabajadores: Number(form.nTrabajadores),
      contacto: form.contacto.trim(),
      correo: form.correo.trim(),
      ...(form.telefono.trim() && { telefono: form.telefono.trim() }),
      ...(esServicios && form.areaServicio && { areaServicio: form.areaServicio }),
      ...(esServicios &&
        form.industriaCliente && { industriaCliente: form.industriaCliente }),
    };

    setEnviando(true);
    try {
      // aceptoPrivacidad y versionPolitica viajan para dejar registro del
      // consentimiento. El backend debe persistirlos y estampar fecha + IP
      // del lado del servidor (ver ConsentimientoPrivacidad).
      // El diagnóstico viene en la misma respuesta: antes se pedía aparte con
      // POST /encuestas/iniciar?empresaId=N, que al ser público permitía crear
      // diagnósticos a nombre de cualquier empresa y dispararle su correo.
      const empresa = await api.post<Empresa & { diagnostico: Diagnostico }>(
        "/empresas",
        {
          ...payload,
          aceptoPrivacidad: true,
          versionPolitica: VERSION_POLITICA,
        },
      );
      router.push(`/encuesta/${empresa.diagnostico.tokenContinuacion}`);
    } catch (err) {
      // Si el backend devolvió un motivo (ej. validación), lo mostramos; si no
      // (caída de red), el mensaje genérico.
      const motivo = err instanceof Error ? err.message : "";
      const tieneCuenta = motivo.includes("ya tiene una cuenta");
      setYaTieneCuenta(tieneCuenta);
      setErrorEnvio(
        tieneCuenta
          ? motivo
          : motivo && !motivo.startsWith("Error ")
            ? `No pudimos guardar tus datos: ${motivo}`
            : "No pudimos guardar tus datos. Revisa tu conexión e inténtalo de nuevo.",
      );
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate>
      <div className="grid gap-x-8 gap-y-9 sm:grid-cols-2">
        <Campo
          className="sm:col-span-2"
          label="Nombre o razón social"
          error={errores.razonSocial}
        >
          <input
            className={inputCls(errores.razonSocial)}
            value={form.razonSocial}
            onChange={(e) => set("razonSocial", e.target.value)}
            placeholder="Comercializadora del Sur SpA"
            autoComplete="organization"
          />
        </Campo>

        <Campo label="RUT de la empresa" error={errores.rut}>
          <input
            className={inputCls(errores.rut)}
            value={form.rut}
            onChange={(e) => set("rut", e.target.value)}
            placeholder="76.123.456-7"
          />
        </Campo>

        <Campo label="Región" error={errores.region}>
          <Select
            value={form.region}
            onChange={(e) => set("region", e.target.value)}
            error={errores.region}
            placeholder="Elige una región"
          >
            {regiones.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </Select>
        </Campo>

        <Campo label="Número de trabajadores" error={errores.nTrabajadores}>
          <input
            className={inputCls(errores.nTrabajadores)}
            value={form.nTrabajadores}
            onChange={(e) => {
              const v = e.target.value.replace(/[^0-9]/g, "");
              setForm((f) => ({
                ...f,
                nTrabajadores: v,
                tamano: tamanoFromN(v),
              }));
              if (errores.nTrabajadores)
                setErrores((er) => ({ ...er, nTrabajadores: undefined }));
            }}
            inputMode="numeric"
            placeholder="24"
          />
        </Campo>

        <Campo label="Tamaño de la empresa"
          hint="según el N de trabajadores">
          <div
            aria-readonly="true"
            className={`${inputCls()} flex items-center ${
              form.tamano ? "text-ink" : "text-muted/70"
            }`}
          >
            {form.tamano
              ? `${form.tamano} · ${rangoTamano(form.tamano)}`
              : "Se completa solo"}
          </div>
        </Campo>

        <Campo className="sm:col-span-2" label="Sector" error={errores.sector}>
          <SelectConOtro
            opciones={OPCIONES_FIJAS.SECTOR}
            value={form.sector}
            onChange={(v) => {
              setForm((f) => ({
                ...f,
                sector: v,
                areaServicio: v === SECTOR_SERVICIOS ? f.areaServicio : "",
                industriaCliente:
                  v === SECTOR_SERVICIOS ? f.industriaCliente : "",
              }));
              if (errores.sector)
                setErrores((er) => ({ ...er, sector: undefined }));
            }}
            error={errores.sector}
            placeholder="Elige un sector"
            otroPlaceholder="Escribe tu sector"
          />
        </Campo>

        {form.sector === SECTOR_SERVICIOS && (
          <div className="rounded-2xl border border-line bg-paper-2 p-6 sm:col-span-2">
            <h3 className="font-display text-base font-semibold text-ink">
              Detalle del servicio
            </h3>
            <p className="mt-1 text-[13px] leading-relaxed text-muted">
              Como prestas servicios, cuéntanos en qué área trabajas y a qué
              industria atiendes.
            </p>

            <div className="mt-5 grid gap-x-8 gap-y-9 sm:grid-cols-2">
              <Campo label="Área del servicio" error={errores.areaServicio}>
                <SelectConOtro
                  opciones={OPCIONES_FIJAS.AREA_SERVICIO}
                  value={form.areaServicio}
                  onChange={(v) => set("areaServicio", v)}
                  error={errores.areaServicio}
                  placeholder="Elige el área"
                  otroPlaceholder="Escribe el área"
                />
              </Campo>

              <Campo
                label="¿A qué industria presta servicios?"
                hint="opcional"
              >
                <SelectConOtro
                  opciones={OPCIONES_FIJAS.INDUSTRIA}
                  value={form.industriaCliente}
                  onChange={(v) => set("industriaCliente", v)}
                  placeholder="Elige una industria"
                  otroPlaceholder="Escribe la industria"
                />
              </Campo>
            </div>

            <p className="mt-4 text-[13px] leading-relaxed text-muted">
              Por ejemplo, una empresa de guardias que cuida bancos presta un
              servicio de seguridad y vigilancia a la industria de servicios
              financieros.
            </p>
          </div>
        )}

        <Campo className="sm:col-span-2" label="Rubro" error={errores.rubro}>
          <input
            className={inputCls(errores.rubro)}
            value={form.rubro}
            onChange={(e) => set("rubro", e.target.value)}
            placeholder="Venta de materiales de construcción"
          />
        </Campo>

        <Campo label="Nombre de contacto" error={errores.contacto}>
          <input
            className={inputCls(errores.contacto)}
            value={form.contacto}
            onChange={(e) => set("contacto", e.target.value)}
            placeholder="María Fernández"
            autoComplete="name"
          />
        </Campo>

        <Campo label="Correo" error={errores.correo}>
          <input
            className={inputCls(errores.correo)}
            value={form.correo}
            onChange={(e) => set("correo", e.target.value)}
            placeholder="maria@empresa.cl"
            type="email"
            autoComplete="email"
          />
        </Campo>

        <Campo
          className="sm:col-span-2"
          label="Teléfono de contacto"
          hint="Si prefieres que te llamemos."
          error={errores.telefono}
        >
          <input
            className={inputCls(errores.telefono)}
            value={form.telefono}
            onChange={(e) => set("telefono", e.target.value)}
            placeholder="+56 9 1234 5678"
            type="tel"
            autoComplete="tel"
          />
        </Campo>
      </div>

      {errorEnvio && (
        <p className="mt-8 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {errorEnvio}
          {yaTieneCuenta && (
            <>
              {" "}
              <Link href="/login" className="font-semibold underline">
                Ir a iniciar sesión
              </Link>
            </>
          )}
        </p>
      )}

      <label className="mt-12 flex items-start gap-3 rounded-xl border border-line bg-white p-4">
        <input
          type="checkbox"
          checked={acepto}
          onChange={(ev) => setAcepto(ev.target.checked)}
          className="mt-0.5 h-5 w-5 flex-none accent-emerald-600"
        />
        <span className="text-[15px] leading-relaxed text-copy">
          Acepto el tratamiento de mis datos personales según la{" "}
          <Link
            href="/privacidad"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-emerald-700 underline underline-offset-2 hover:text-emerald-600"
          >
            Política de Privacidad
          </Link>{" "}
          de PPT HR Solutions SpA, conforme a la Ley N° 21.719.
        </span>
      </label>

      <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-xs text-[15px] text-muted">
          Al continuar abrimos tu diagnóstico y comienzas a responder.
        </p>
        <button
          type="submit"
          disabled={enviando || !acepto}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-8 py-4 text-base font-semibold text-white transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {enviando ? "Guardando…" : "Ir al diagnóstico"}
          {!enviando && (
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
            >
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          )}
        </button>
      </div>
    </form>
  );
}

/* ---------- Campos con estilo editorial (subrayado) ---------- */

function Campo({
  label,
  hint,
  error,
  className,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <label className={`block ${className ?? ""}`}>
      <span className="text-[15px] font-semibold text-ink">{label}</span>
      {hint && <span className="ml-2 text-[13px] text-muted">{hint}</span>}
      <div className="mt-2.5">{children}</div>
      {error && (
        <span className="mt-2 block text-[13px] text-red-600">{error}</span>
      )}
    </label>
  );
}

function Select({
  error,
  placeholder,
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement> & {
  error?: string;
  placeholder: string;
}) {
  return (
    <div className="relative">
      <select
        {...props}
        className={`${inputCls(error)} appearance-none pr-8 ${
          props.value ? "text-ink" : "text-muted"
        }`}
      >
        <option value="" disabled>
          {placeholder}
        </option>
        {children}
      </select>
      <svg
        className="pointer-events-none absolute right-0 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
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
    </div>
  );
}

/**
 * Select con opción "Otro…" que revela un input para escribir un valor a mano.
 * El valor efectivo (elegido o escrito) se sube al padre por `onChange`. El
 * backend normaliza y, si es nuevo, lo agrega al catálogo.
 */
function SelectConOtro({
  opciones,
  value,
  onChange,
  placeholder,
  otroPlaceholder,
  error,
}: {
  opciones: string[];
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  otroPlaceholder: string;
  error?: string;
}) {
  const [otroManual, setOtroManual] = useState(false);
  // "Otro" está activo si el usuario lo eligió, o si el valor actual no está en
  // la lista (p. ej. un valor escrito antes o que aún no volvió del catálogo).
  const otro = otroManual || (value !== "" && !opciones.includes(value));

  return (
    <>
      <Select
        value={otro ? OTRO : value}
        onChange={(e) => {
          if (e.target.value === OTRO) {
            setOtroManual(true);
            onChange("");
          } else {
            setOtroManual(false);
            onChange(e.target.value);
          }
        }}
        error={error}
        placeholder={placeholder}
      >
        {opciones.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
        <option value={OTRO}>Otro…</option>
      </Select>
      {otro && (
        <input
          className={`${inputCls(error)} mt-3`}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={otroPlaceholder}
          autoFocus
        />
      )}
    </>
  );
}

function inputCls(error?: string) {
  return `w-full rounded-none border-0 border-b-2 bg-transparent px-0 pb-2.5 text-[17px] text-ink outline-none transition-colors placeholder:text-muted/70 focus:border-emerald-500 ${
    error ? "border-red-400" : "border-line hover:border-muted"
  }`;
}
