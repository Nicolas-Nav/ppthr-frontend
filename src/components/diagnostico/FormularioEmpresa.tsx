"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { regiones, sectores, tamanos } from "@/lib/catalogos";
import { VERSION_POLITICA } from "@/lib/privacidad";
import type { CreateEmpresaInput, Diagnostico, Empresa } from "@/types";

interface FormState {
  razonSocial: string;
  rut: string;
  region: string;
  tamano: string;
  nTrabajadores: string;
  sector: string;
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
  rubro: "",
  contacto: "",
  correo: "",
  telefono: "",
};

type Errores = Partial<Record<keyof FormState, string>>;

function validar(f: FormState): Errores {
  const e: Errores = {};
  if (!f.razonSocial.trim()) e.razonSocial = "Ingresa el nombre o razón social.";
  if (!f.rut.trim()) e.rut = "Ingresa el RUT de la empresa.";
  if (!f.region) e.region = "Selecciona una región.";
  if (!f.tamano) e.tamano = "Selecciona el tamaño.";
  const n = Number(f.nTrabajadores);
  if (!f.nTrabajadores.trim() || !Number.isInteger(n) || n < 1)
    e.nTrabajadores = "Indica cuántas personas trabajan.";
  if (!f.sector) e.sector = "Selecciona un sector.";
  if (!f.rubro.trim()) e.rubro = "Describe el rubro.";
  if (!f.contacto.trim()) e.contacto = "Ingresa el nombre de contacto.";
  if (!f.correo.trim()) e.correo = "Ingresa un correo.";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.correo))
    e.correo = "Revisa el formato del correo.";
  if (f.telefono.trim() && !/^[+0-9\s()-]{7,}$/.test(f.telefono))
    e.telefono = "Revisa el formato del teléfono.";
  return e;
}

export function FormularioEmpresa() {
  const router = useRouter();
  const [form, setForm] = useState<FormState>(vacio);
  const [errores, setErrores] = useState<Errores>({});
  const [acepto, setAcepto] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [errorEnvio, setErrorEnvio] = useState<string | null>(null);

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

    // telefono queda fuera del payload hasta que exista Empresa.telefono en el backend.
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
    };

    setEnviando(true);
    try {
      // aceptoPrivacidad y versionPolitica viajan para dejar registro del
      // consentimiento. El backend debe persistirlos y estampar fecha + IP
      // del lado del servidor (ver ConsentimientoPrivacidad).
      const empresa = await api.post<Empresa>("/empresas", {
        ...payload,
        aceptoPrivacidad: true,
        versionPolitica: VERSION_POLITICA,
      });
      const diagnostico = await api.post<Diagnostico>(
        `/encuestas/iniciar?empresaId=${empresa.id}`,
      );
      router.push(`/encuesta/${diagnostico.tokenContinuacion}`);
    } catch {
      setErrorEnvio(
        "No pudimos guardar tus datos. Revisa tu conexión e inténtalo de nuevo.",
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

        <Campo label="Tamaño de la empresa" error={errores.tamano}>
          <Select
            value={form.tamano}
            onChange={(e) => set("tamano", e.target.value)}
            error={errores.tamano}
            placeholder="Elige el tamaño"
          >
            {tamanos.map((t) => (
              <option key={t.valor} value={t.valor}>
                {t.valor} · {t.rango}
              </option>
            ))}
          </Select>
        </Campo>

        <Campo label="Número de trabajadores" error={errores.nTrabajadores}>
          <input
            className={inputCls(errores.nTrabajadores)}
            value={form.nTrabajadores}
            onChange={(e) =>
              set("nTrabajadores", e.target.value.replace(/[^0-9]/g, ""))
            }
            inputMode="numeric"
            placeholder="24"
          />
        </Campo>

        <Campo label="Sector" error={errores.sector}>
          <Select
            value={form.sector}
            onChange={(e) => set("sector", e.target.value)}
            error={errores.sector}
            placeholder="Elige un sector"
          >
            {sectores.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
        </Campo>

        <Campo label="Rubro" error={errores.rubro}>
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

function inputCls(error?: string) {
  return `w-full rounded-none border-0 border-b-2 bg-transparent px-0 pb-2.5 text-[17px] text-ink outline-none transition-colors placeholder:text-muted/70 focus:border-emerald-500 ${
    error ? "border-red-400" : "border-line hover:border-muted"
  }`;
}
