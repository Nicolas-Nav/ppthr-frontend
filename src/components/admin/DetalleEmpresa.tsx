"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";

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

const SERVICIO_LABEL: Record<SolicitudDet["tipoServicio"], string> = {
  PLAN_ACCION: "Plan de Acción",
  ACOMPANAMIENTO: "Acompañamiento",
};

const ESTADO_SOL_TONO: Record<SolicitudDet["estado"], string> = {
  SOLICITADO: "bg-amber-50 text-amber-700",
  CONFIRMADO: "bg-emerald-50 text-emerald-700",
  PAGADO: "bg-emerald-100 text-emerald-800",
};

function fecha(iso: string): string {
  return new Date(iso).toLocaleDateString("es-CL", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function estadoDiag(diags: DiagnosticoDet[]): { label: string; tono: string } {
  if (diags.some((d) => d.estado === "COMPLETADO"))
    return { label: "Encuesta completa", tono: "bg-emerald-50 text-emerald-700" };
  if (diags.some((d) => d.estado === "INICIADO"))
    return { label: "Encuesta incompleta", tono: "bg-amber-50 text-amber-700" };
  return { label: "Interesado", tono: "bg-paper-2 text-muted" };
}

function ultimoCompletado(diags: DiagnosticoDet[]): DiagnosticoDet | null {
  const c = diags
    .filter((d) => d.estado === "COMPLETADO")
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return c.length ? c[0] : null;
}

function StatTile({
  label,
  valor,
  sub,
}: {
  label: string;
  valor: string;
  sub?: string;
}) {
  return (
    <div className="rounded-2xl border border-line bg-white px-4 py-3">
      <p className="text-[11px] uppercase tracking-wide text-muted">{label}</p>
      <p className="mt-1 text-xl font-bold tabular-nums text-ink">{valor}</p>
      {sub && <p className="text-[12px] text-muted">{sub}</p>}
    </div>
  );
}

function Campo({ label, valor }: { label: string; valor: string }) {
  return (
    <div>
      <dt className="text-[11px] uppercase tracking-wide text-muted">{label}</dt>
      <dd className="mt-0.5 text-[14px] text-ink">{valor || "—"}</dd>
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
  const [accion, setAccion] = useState<string | null>(null);
  const [accionError, setAccionError] = useState<string | null>(null);
  const [invitando, setInvitando] = useState(false);
  const [confirmacion, setConfirmacion] = useState<
    null | "convertir" | "eliminar"
  >(null);
  const [procesando, setProcesando] = useState(false);

  function cargar() {
    return api
      .get<EmpresaDet>(`/empresas/${empresaId}`)
      .then((d) => setEmpresa(d))
      .catch((e: unknown) =>
        setError(e instanceof Error ? e.message : "No se pudo cargar la empresa."),
      );
  }

  useEffect(() => {
    if (!Number.isNaN(empresaId)) void cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [empresaId]);

  if (Number.isNaN(empresaId))
    return (
      <main className="flex flex-1 flex-col px-6 py-10 sm:px-10">
        <Link href="/empresas" className="text-[13px] text-emerald-700 hover:underline">
          ← Volver a empresas
        </Link>
        <p className="mt-6 text-sm text-rose-600">Empresa no válida.</p>
      </main>
    );

  if (error)
    return (
      <main className="flex flex-1 flex-col px-6 py-10 sm:px-10">
        <Link href="/empresas" className="text-[13px] text-emerald-700 hover:underline">
          ← Volver a empresas
        </Link>
        <p className="mt-6 text-sm text-rose-600">{error}</p>
      </main>
    );

  if (!empresa)
    return (
      <main className="flex flex-1 flex-col px-6 py-10 sm:px-10">
        <p className="mt-6 text-sm text-muted">Cargando empresa…</p>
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
    setAccion(null);
    setAccionError(null);
    setEditando(true);
  }

  async function guardar() {
    setGuardando(true);
    setAccionError(null);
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
      setAccion("Datos actualizados.");
    } catch (e: unknown) {
      setAccionError(e instanceof Error ? e.message : "No se pudo guardar.");
    } finally {
      setGuardando(false);
    }
  }

  async function convertir() {
    setProcesando(true);
    setAccionError(null);
    try {
      await api.post("/clientes-suite", { empresaId });
      setConfirmacion(null);
      await cargar();
      setAccion("Empresa convertida en Cliente Suite.");
    } catch (e: unknown) {
      setAccionError(e instanceof Error ? e.message : "No se pudo convertir.");
    } finally {
      setProcesando(false);
    }
  }

  async function invitar() {
    if (!empresa?.clienteSuite) return;
    setInvitando(true);
    setAccion(null);
    setAccionError(null);
    try {
      await api.post("/usuarios/invitar", {
        clienteSuiteId: empresa.clienteSuite.id,
      });
      setAccion("Invitación enviada al correo de la empresa.");
    } catch (e: unknown) {
      setAccionError(
        e instanceof Error ? e.message : "No se pudo enviar la invitación.",
      );
    } finally {
      setInvitando(false);
    }
  }

  async function eliminar() {
    setProcesando(true);
    setAccionError(null);
    try {
      await api.del(`/empresas/${empresaId}`);
      router.push("/empresas");
    } catch (e: unknown) {
      setAccionError(e instanceof Error ? e.message : "No se pudo eliminar.");
      setProcesando(false);
    }
  }

  return (
    <main className="flex flex-1 flex-col px-6 py-10 sm:px-10">
      <Link
        href="/empresas"
        className="mb-4 text-[13px] text-emerald-700 hover:underline"
      >
        ← Volver a empresas
      </Link>

      <AdminHeader
        eyebrow="Panel · Empresa"
        titulo={empresa.razonSocial}
        descripcion={`${empresa.rut} · ${empresa.tamano} · ${empresa.sector}`}
      />

      {esCliente && (
        <p className="mt-4 inline-flex w-fit items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-[12px] font-semibold text-emerald-700">
          ✓ Cliente Suite desde {fecha(empresa.clienteSuite!.fechaAlta)}
        </p>
      )}

      {/* Indicadores clave */}
      <section className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile label="Estado" valor={est.label} />
        <StatTile
          label="Madurez"
          valor={madurez != null ? `${madurez}%` : "—"}
          sub={completado?.nivelGlobal != null ? `Nivel ${completado.nivelGlobal}` : undefined}
        />
        <StatTile
          label="Diagnósticos"
          valor={`${nCompletados}/${empresa.diagnosticos.length}`}
          sub="completados / totales"
        />
        <StatTile
          label="Solicitudes de plan"
          valor={String(empresa.solicitudes.length)}
        />
      </section>

      {(accion || accionError) && (
        <p
          className={`mt-4 text-[13px] ${accionError ? "text-rose-600" : "text-emerald-700"}`}
        >
          {accionError ?? accion}
        </p>
      )}

      {/* Ficha */}
      <section className="mt-6 rounded-2xl border border-line bg-white p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-ink">Ficha</h2>
          {!editando && (
            <button
              type="button"
              onClick={abrirEdicion}
              className="rounded-lg border border-line px-3 py-1.5 text-[13px] font-medium text-ink transition-colors hover:bg-paper-2"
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
                <span className="text-[11px] uppercase tracking-wide text-muted">
                  {label}
                </span>
                <input
                  type={key === "nTrabajadores" ? "number" : "text"}
                  value={form[key]}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, [key]: e.target.value }))
                  }
                  className="mt-1 w-full rounded-lg border border-line bg-paper px-3 py-2 text-[14px] text-ink outline-none focus:border-emerald-500"
                />
              </label>
            ))}
            <div className="flex items-center gap-2 sm:col-span-2">
              <button
                type="button"
                onClick={guardar}
                disabled={guardando}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
              >
                {guardando ? "Guardando…" : "Guardar"}
              </button>
              <button
                type="button"
                onClick={() => setEditando(false)}
                className="rounded-lg border border-line px-4 py-2 text-[13px] font-medium text-ink transition-colors hover:bg-paper-2"
              >
                Cancelar
              </button>
            </div>
          </div>
        ) : (
          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Campo label="Contacto" valor={empresa.contacto} />
            <Campo label="Correo" valor={empresa.correo} />
            <Campo label="Teléfono" valor={empresa.telefono ?? ""} />
            <Campo label="Tamaño" valor={empresa.tamano} />
            <Campo label="N° trabajadores" valor={String(empresa.nTrabajadores)} />
            <Campo label="Sector" valor={empresa.sector} />
            <Campo label="Rubro" valor={empresa.rubro} />
            <Campo label="Región" valor={empresa.region} />
            <Campo label="Registrada" valor={fecha(empresa.createdAt)} />
            {empresa.areaServicio && (
              <Campo label="Área de servicio" valor={empresa.areaServicio} />
            )}
            {empresa.industriaCliente && (
              <Campo label="Industria cliente" valor={empresa.industriaCliente} />
            )}
            <Campo
              label="Consentimiento (Ley 21.719)"
              valor={
                empresa.aceptoPrivacidad
                  ? `Aceptado ${empresa.fechaConsentimiento ? "· " + fecha(empresa.fechaConsentimiento) : ""} (v${empresa.versionPolitica ?? "—"})`
                  : "Sin registro"
              }
            />
          </dl>
        )}
      </section>

      {/* Diagnósticos */}
      <section className="mt-6 rounded-2xl border border-line bg-white p-5">
        <h2 className="mb-4 font-display text-lg font-bold text-ink">
          Diagnósticos
        </h2>
        {empresa.diagnosticos.length === 0 ? (
          <p className="text-[13px] text-muted">Aún no inició ningún diagnóstico.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead>
                <tr className="border-b border-line text-left text-[11px] uppercase tracking-wide text-muted">
                  <th className="py-2 pr-4 font-semibold">Fecha</th>
                  <th className="py-2 pr-4 font-semibold">Estado</th>
                  <th className="py-2 pr-4 text-right font-semibold">Madurez</th>
                  <th className="py-2 pr-4 font-semibold">Nivel</th>
                  <th className="py-2 font-semibold">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {empresa.diagnosticos
                  .slice()
                  .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
                  .map((d) => (
                    <tr key={d.id} className="border-b border-line last:border-0">
                      <td className="py-2 pr-4 text-[13px] tabular-nums text-copy">
                        {fecha(d.createdAt)}
                      </td>
                      <td className="py-2 pr-4">
                        <span className="text-[13px] text-copy">
                          {d.estado === "COMPLETADO"
                            ? "Completado"
                            : d.estado === "INICIADO"
                              ? "En curso"
                              : "Formulario"}
                        </span>
                      </td>
                      <td className="py-2 pr-4 text-right tabular-nums text-ink">
                        {d.madurezGlobalPct != null
                          ? `${Math.round(Number(d.madurezGlobalPct))}%`
                          : "—"}
                      </td>
                      <td className="py-2 pr-4 text-[13px] text-copy">
                        {d.nivelGlobal ?? "—"}
                      </td>
                      <td className="py-2">
                        <div className="flex gap-2">
                          {d.estado === "COMPLETADO" && (
                            <>
                              <Link
                                href={`/resultados/${d.tokenContinuacion}`}
                                className="rounded-lg bg-paper-2 px-2.5 py-1 text-[12px] font-medium text-ink hover:bg-line"
                              >
                                Resultados
                              </Link>
                              <Link
                                href={`/informes?diagnostico=${d.id}&empresa=${encodeURIComponent(empresa.razonSocial)}`}
                                className="rounded-lg bg-emerald-50 px-2.5 py-1 text-[12px] font-semibold text-emerald-700 hover:bg-emerald-100"
                              >
                                Informes
                              </Link>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Solicitudes */}
      {empresa.solicitudes.length > 0 && (
        <section className="mt-6 rounded-2xl border border-line bg-white p-5">
          <h2 className="mb-4 font-display text-lg font-bold text-ink">
            Solicitudes de plan
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] text-sm">
              <thead>
                <tr className="border-b border-line text-left text-[11px] uppercase tracking-wide text-muted">
                  <th className="py-2 pr-4 font-semibold">Servicio</th>
                  <th className="py-2 pr-4 text-right font-semibold">Monto (UF)</th>
                  <th className="py-2 pr-4 font-semibold">Estado</th>
                  <th className="py-2 font-semibold">Fecha</th>
                </tr>
              </thead>
              <tbody>
                {empresa.solicitudes.map((s) => (
                  <tr key={s.id} className="border-b border-line last:border-0">
                    <td className="py-2 pr-4 text-[13px] text-copy">
                      {SERVICIO_LABEL[s.tipoServicio]}
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums text-ink">
                      {Number(s.montoUf)}
                    </td>
                    <td className="py-2 pr-4">
                      <span
                        className={`inline-block rounded-full px-2 py-0.5 text-[12px] font-semibold ${ESTADO_SOL_TONO[s.estado]}`}
                      >
                        {s.estado}
                      </span>
                    </td>
                    <td className="py-2 text-[13px] tabular-nums text-muted">
                      {fecha(s.fecha)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Acciones */}
      <section className="mt-6 flex flex-wrap items-center gap-3">
        {!esCliente && (
          <button
            type="button"
            onClick={() => setConfirmacion("convertir")}
            className="rounded-lg bg-navy-900 px-4 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-navy-800"
          >
            Convertir en Cliente Suite
          </button>
        )}
        {esCliente && (
          <button
            type="button"
            onClick={invitar}
            disabled={invitando}
            title="Envía al correo de la empresa un link para que cree su contraseña"
            className="rounded-lg bg-emerald-600 px-4 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
          >
            {invitando ? "Enviando…" : "Enviar invitación de cuenta"}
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
          className="rounded-lg border border-rose-200 px-4 py-2 text-[13px] font-semibold text-rose-600 transition-colors hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Eliminar empresa
        </button>
      </section>

      <ConfirmDialog
        abierto={confirmacion === "convertir"}
        tono="emerald"
        titulo="Convertir en Cliente Suite"
        mensaje={
          <>
            <strong>{empresa.razonSocial}</strong> pasará a ser Cliente Suite y
            podrá acceder a su plataforma. Después podrás enviarle la invitación
            de cuenta. Esta acción es irreversible.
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
