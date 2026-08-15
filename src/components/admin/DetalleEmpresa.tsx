"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { InformesEmpresa } from "@/components/admin/InformesEmpresa";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/Toast";

interface DiagnosticoDet {
  id: number;
  estado: "FORMULARIO" | "INICIADO" | "COMPLETADO";
  madurezGlobalPct: string | number | null;
  nivelGlobal: number | null;
  tokenContinuacion: string;
  createdAt: string;
}

interface SolicitudDet {
  id: number;
  tipoServicio: "PLAN_ACCION" | "ACOMPANAMIENTO";
  estado: "SOLICITADO" | "CONFIRMADO" | "PAGADO";
  montoUf: string | number;
  fecha: string;
}

interface ClienteSuiteDet {
  id: number;
  razonSocial: string;
  fechaAlta: string;
  // true cuando la empresa ya usó la invitación y creó su contraseña.
  cuentaActiva: boolean;
}

interface EmpresaDet {
  id: number;
  razonSocial: string;
  rut: string;
  tamano: string;
  sector: string;
  rubro: string;
  nTrabajadores: number;
  contacto: string;
  correo: string;
  telefono: string | null;
  areaServicio: string | null;
  industriaCliente: string | null;
  region: string;
  createdAt: string;
  aceptoPrivacidad?: boolean;
  versionPolitica?: string | null;
  fechaConsentimiento?: string | null;
  diagnosticos: DiagnosticoDet[];
  solicitudes: SolicitudDet[];
  clienteSuite: ClienteSuiteDet | null;
}

type Tono = "emerald" | "amber" | "muted";
const TONO_CHIP: Record<Tono, string> = {
  emerald: "bg-emerald-50 text-emerald-700",
  amber: "bg-amber-50 text-amber-700",
  muted: "bg-paper-2 text-muted",
};
const TONO_AVATAR: Record<Tono, string> = {
  emerald: "bg-emerald-500",
  amber: "bg-amber-500",
  muted: "bg-navy-700",
};

function fecha(iso: string): string {
  return new Date(iso).toLocaleDateString("es-CL", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function estadoDiag(diags: DiagnosticoDet[]): { label: string; tono: Tono } {
  if (diags.some((d) => d.estado === "COMPLETADO"))
    return { label: "Encuesta completa", tono: "emerald" };
  if (diags.some((d) => d.estado === "INICIADO"))
    return { label: "Encuesta incompleta", tono: "amber" };
  return { label: "Interesado", tono: "muted" };
}

function ultimoCompletado(diags: DiagnosticoDet[]): DiagnosticoDet | null {
  const c = diags
    .filter((d) => d.estado === "COMPLETADO")
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return c.length ? c[0] : null;
}

function inicialDe(razonSocial: string): string {
  return razonSocial.trim().charAt(0).toUpperCase() || "?";
}

function BotonVolver() {
  return (
    <Link
      href="/empresas"
      className="inline-block w-fit rounded-xl border border-line bg-white px-3.5 py-2 text-[13px] font-semibold text-ink transition-colors hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700"
    >
      Volver a empresas
    </Link>
  );
}

function Campo({ label, valor }: { label: string; valor: string }) {
  return (
    <div>
      <dt className="text-[11px] font-semibold uppercase tracking-wide text-muted">
        {label}
      </dt>
      <dd className="mt-1 text-[14px] text-ink">{valor || "Sin dato"}</dd>
    </div>
  );
}

export function DetalleEmpresa({ empresaId }: { empresaId: number }) {
  const router = useRouter();
  const [empresa, setEmpresa] = useState<EmpresaDet | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editando, setEditando] = useState(false);
  const [form, setForm] = useState({
    contacto: "",
    correo: "",
    telefono: "",
    region: "",
    nTrabajadores: "",
  });
  const [guardando, setGuardando] = useState(false);
  const [invitando, setInvitando] = useState(false);
  const toast = useToast();
  const [confirmacion, setConfirmacion] = useState<
    null | "convertir" | "eliminar"
  >(null);
  const [procesando, setProcesando] = useState(false);

  function cargar() {
    return api
      .get<EmpresaDet>(`/empresas/${empresaId}`)
      .then((d) => setEmpresa(d))
      .catch((e: unknown) =>
        setError(
          e instanceof Error ? e.message : "No se pudo cargar la empresa.",
        ),
      );
  }

  useEffect(() => {
    if (!Number.isNaN(empresaId)) void cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [empresaId]);

  if (Number.isNaN(empresaId))
    return (
      <main className="flex flex-1 flex-col gap-4 px-6 py-10 sm:px-10">
        <BotonVolver />
        <p className="text-sm text-rose-600">Empresa no válida.</p>
      </main>
    );

  if (error)
    return (
      <main className="flex flex-1 flex-col gap-4 px-6 py-10 sm:px-10">
        <BotonVolver />
        <p className="text-sm text-rose-600">{error}</p>
      </main>
    );

  if (!empresa)
    return (
      <main className="flex flex-1 flex-col px-6 py-10 sm:px-10">
        <p className="text-sm text-muted">Cargando empresa…</p>
      </main>
    );

  const est = estadoDiag(empresa.diagnosticos);
  const completado = ultimoCompletado(empresa.diagnosticos);
  const madurez =
    completado && completado.madurezGlobalPct != null
      ? Math.round(Number(completado.madurezGlobalPct))
      : null;
  const nCompletados = empresa.diagnosticos.filter(
    (d) => d.estado === "COMPLETADO",
  ).length;
  const esCliente = empresa.clienteSuite != null;

  function abrirEdicion() {
    if (!empresa) return;
    setForm({
      contacto: empresa.contacto,
      correo: empresa.correo,
      telefono: empresa.telefono ?? "",
      region: empresa.region,
      nTrabajadores: String(empresa.nTrabajadores),
    });
    setEditando(true);
  }

  async function guardar() {
    setGuardando(true);
    try {
      await api.patch(`/empresas/${empresaId}`, {
        contacto: form.contacto,
        correo: form.correo,
        telefono: form.telefono || undefined,
        region: form.region,
        nTrabajadores: Number(form.nTrabajadores),
      });
      await cargar();
      setEditando(false);
      toast.exito("Datos de la empresa actualizados.");
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "No se pudo guardar.");
    } finally {
      setGuardando(false);
    }
  }

  async function convertir() {
    setProcesando(true);
    try {
      const creado = await api.post<{ invitacionEnviada: boolean }>(
        "/clientes-suite",
        { empresaId },
      );
      setConfirmacion(null);
      await cargar();
      const nombre = empresa?.razonSocial ?? "La empresa";
      if (creado?.invitacionEnviada) {
        toast.exito(
          `${nombre} ya es Cliente Suite. Le enviamos la invitación a ${empresa?.correo ?? "su correo"} para que cree su contraseña.`,
        );
      } else {
        // La conversión es lo importante y ya quedó; el correo se reintenta a
        // mano con "Reenviar invitación".
        toast.error(
          `${nombre} ya es Cliente Suite, pero no pudimos enviarle la invitación. Revisa su correo y reenvíala.`,
        );
      }
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "No se pudo convertir.");
    } finally {
      setProcesando(false);
    }
  }

  async function invitar() {
    if (!empresa?.clienteSuite) return;
    setInvitando(true);
    try {
      await api.post("/usuarios/invitar", {
        clienteSuiteId: empresa.clienteSuite.id,
      });
      toast.exito(
        `Invitación reenviada a ${empresa.correo}. El link anterior queda sin efecto.`,
      );
    } catch (e: unknown) {
      toast.error(
        e instanceof Error ? e.message : "No se pudo enviar la invitación.",
      );
    } finally {
      setInvitando(false);
    }
  }

  async function eliminar() {
    setProcesando(true);
    try {
      await api.del(`/empresas/${empresaId}`);
      router.push("/empresas");
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "No se pudo eliminar.");
      setProcesando(false);
    }
  }

  return (
    <main className="flex flex-1 flex-col gap-5 px-6 py-10 sm:px-10">
      <BotonVolver />

      {/* Hero: identidad de la empresa + estado en un solo bloque navy */}
      <section className="dg-fade-up relative overflow-hidden rounded-3xl bg-navy-900 p-7 text-ondark sm:p-8">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full"
          style={{
            background:
              "radial-gradient(circle, rgba(34,185,138,0.20), transparent 70%)",
          }}
        />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4">
            <span
              className={`flex h-14 w-14 flex-none items-center justify-center rounded-2xl font-display text-xl font-bold text-white ${TONO_AVATAR[est.tono]}`}
            >
              {inicialDe(empresa.razonSocial)}
            </span>
            <div>
              <h1 className="font-display text-2xl font-bold leading-tight tracking-tight sm:text-3xl">
                {empresa.razonSocial}
              </h1>
              <p className="mt-1.5 text-[13.5px] text-ondark-soft">
                {empresa.rut} · {empresa.tamano} · {empresa.sector}
              </p>
              {esCliente && (
                <p className="mt-2 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-emerald-300">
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
                    <path d="M20 6 9 17l-5-5" />
                  </svg>
                  Cliente Suite desde {fecha(empresa.clienteSuite!.fechaAlta)}
                </p>
              )}
            </div>
          </div>

          {/* Mini-KPIs: estado, madurez, diagnósticos completados */}
          <div className="flex flex-wrap gap-2.5 sm:flex-col sm:items-end">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12.5px] font-semibold ${TONO_CHIP[est.tono]}`}
            >
              {est.label}
            </span>
            <p className="text-[13px] text-ondark-soft">
              {madurez != null ? (
                <>
                  <span className="font-display text-lg font-bold text-emerald-300">
                    {madurez}%
                  </span>{" "}
                  madurez
                  {completado?.nivelGlobal != null &&
                    ` · nivel ${completado.nivelGlobal}`}
                </>
              ) : (
                "Sin diagnóstico completado"
              )}
            </p>
            {empresa.diagnosticos.length > 0 && (
              <p className="text-[12px] text-ondark-soft/80">
                {nCompletados} de {empresa.diagnosticos.length} diagnósticos
                completados
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Ficha */}
      <section className="rounded-2xl border border-line bg-white p-6">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-ink">
            Datos de la empresa
          </h2>
          {!editando && (
            <button
              type="button"
              onClick={abrirEdicion}
              className="rounded-lg border border-line px-3 py-1.5 text-[13px] font-semibold text-ink transition-colors hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700"
            >
              Editar
            </button>
          )}
        </div>

        {editando ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {(
              [
                ["contacto", "Contacto"],
                ["correo", "Correo"],
                ["telefono", "Teléfono"],
                ["region", "Región"],
                ["nTrabajadores", "N° trabajadores"],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="block">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                  {label}
                </span>
                <input
                  type={key === "nTrabajadores" ? "number" : "text"}
                  value={form[key]}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, [key]: e.target.value }))
                  }
                  className="mt-1.5 w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-[14px] text-ink outline-none transition-colors focus:border-emerald-500"
                />
              </label>
            ))}
            <div className="flex items-center gap-2 sm:col-span-2">
              <button
                type="button"
                onClick={guardar}
                disabled={guardando}
                className="rounded-xl bg-emerald-600 px-4 py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-emerald-500 disabled:opacity-50"
              >
                {guardando ? "Guardando…" : "Guardar"}
              </button>
              <button
                type="button"
                onClick={() => setEditando(false)}
                className="rounded-xl border border-line px-4 py-2.5 text-[13px] font-semibold text-ink transition-colors hover:bg-paper-2"
              >
                Cancelar
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div>
              <p className="mb-3 text-[11px] font-semibold uppercase tracking-wide text-emerald-700">
                Contacto
              </p>
              <dl className="grid gap-4 sm:grid-cols-3">
                <Campo label="Nombre" valor={empresa.contacto} />
                <Campo label="Correo" valor={empresa.correo} />
                <Campo label="Teléfono" valor={empresa.telefono ?? ""} />
              </dl>
            </div>

            <div className="border-t border-line pt-5">
              <p className="mb-3 text-[11px] font-semibold uppercase tracking-wide text-emerald-700">
                Empresa
              </p>
              <dl className="grid gap-4 sm:grid-cols-3">
                <Campo label="Tamaño" valor={empresa.tamano} />
                <Campo
                  label="N° trabajadores"
                  valor={String(empresa.nTrabajadores)}
                />
                <Campo label="Sector" valor={empresa.sector} />
                <Campo label="Rubro" valor={empresa.rubro} />
                <Campo label="Región" valor={empresa.region} />
                <Campo label="Registrada" valor={fecha(empresa.createdAt)} />
                {empresa.areaServicio && (
                  <Campo
                    label="Área de servicio"
                    valor={empresa.areaServicio}
                  />
                )}
                {empresa.industriaCliente && (
                  <Campo
                    label="Industria cliente"
                    valor={empresa.industriaCliente}
                  />
                )}
              </dl>
            </div>

            <div className="border-t border-line pt-5">
              <p className="mb-3 text-[11px] font-semibold uppercase tracking-wide text-emerald-700">
                Privacidad
              </p>
              <dl className="grid gap-4 sm:grid-cols-3">
                <Campo
                  label="Consentimiento (Ley 21.719)"
                  valor={
                    empresa.aceptoPrivacidad
                      ? `Aceptado ${empresa.fechaConsentimiento ? "· " + fecha(empresa.fechaConsentimiento) : ""} (v${empresa.versionPolitica ?? "s/d"})`
                      : "Sin registro"
                  }
                />
              </dl>
            </div>
          </div>
        )}
      </section>

      {/* Informes (del último diagnóstico completado) */}
      {completado && (
        <InformesEmpresa
          diagnosticoId={completado.id}
          empresaNombre={empresa.razonSocial}
          esCliente={esCliente}
        />
      )}

      {/* Acciones */}
      <section className="rounded-2xl border border-line bg-white p-6">
        <h2 className="mb-4 font-display text-lg font-bold text-ink">
          Acciones
        </h2>
        <div className="flex flex-wrap items-center gap-3">
          {!esCliente && (
            <button
              type="button"
              onClick={() => setConfirmacion("convertir")}
              className="rounded-xl bg-navy-900 px-4 py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-navy-800"
            >
              Convertir en Cliente Suite
            </button>
          )}
          {/* La invitación ya sale al convertir. Este botón queda solo como
              recuperación —el link caduca a los 7 días, o el correo puede
              rebotar— y desaparece apenas la empresa activa su cuenta. */}
          {esCliente && !empresa.clienteSuite?.cuentaActiva && (
            <button
              type="button"
              onClick={invitar}
              disabled={invitando}
              title="Vuelve a enviar el link para crear la contraseña (el anterior caduca a los 7 días)"
              className="rounded-xl border border-emerald-300 px-4 py-2.5 text-[13px] font-semibold text-emerald-700 transition-colors hover:bg-emerald-50 disabled:opacity-50"
            >
              {invitando ? "Enviando…" : "Reenviar invitación"}
            </button>
          )}
          <button
            type="button"
            onClick={() => setConfirmacion("eliminar")}
            disabled={esCliente}
            title={
              esCliente
                ? "No se puede eliminar una empresa que ya es Cliente Suite"
                : undefined
            }
            className="rounded-xl border border-rose-200 px-4 py-2.5 text-[13px] font-semibold text-rose-600 transition-colors hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Eliminar empresa
          </button>
        </div>
      </section>

      <ConfirmDialog
        abierto={confirmacion === "convertir"}
        tono="emerald"
        titulo="Convertir en Cliente Suite"
        mensaje={
          <>
            <span className="block">
              Estás convirtiendo la empresa{" "}
              <strong>{empresa.razonSocial}</strong> en{" "}
              <strong>Cliente Suite</strong>.
            </span>
            <span className="mt-2 block text-[13px] text-muted">
              Le enviaremos de inmediato la invitación a{" "}
              <strong>{empresa.correo}</strong> para que cree su contraseña y
              entre a su plataforma. Esta acción es irreversible.
            </span>
          </>
        }
        confirmarLabel="Convertir"
        procesando={procesando}
        onConfirmar={convertir}
        onCancelar={() => setConfirmacion(null)}
      />

      <ConfirmDialog
        abierto={confirmacion === "eliminar"}
        tono="rose"
        titulo={`Eliminar "${empresa.razonSocial}"`}
        mensaje="Se borran sus diagnósticos, respuestas, informes y solicitudes. No se puede deshacer."
        confirmarLabel="Eliminar"
        procesando={procesando}
        onConfirmar={eliminar}
        onCancelar={() => setConfirmacion(null)}
      />
    </main>
  );
}
