"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useToast } from "@/components/ui/Toast";

interface EstadoUtm {
  utmClp: number;
  fuente: "mindicador.cl" | "referencia";
  actualizadoEn: string;
}

function fmtCLP(n: number): string {
  return "$" + n.toLocaleString("es-CL");
}

function fmtFecha(iso: string): string {
  return new Date(iso).toLocaleString("es-CL", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function PanelConfiguracion() {
  const toast = useToast();
  const [estado, setEstado] = useState<EstadoUtm | null>(null);
  const [cargando, setCargando] = useState(true);
  const [refrescando, setRefrescando] = useState(false);

  useEffect(() => {
    let vivo = true;
    api
      .get<EstadoUtm>("/configuracion/utm")
      .then((e) => vivo && setEstado(e))
      .catch(() => vivo && toast.error("No pudimos cargar el valor de la UTM."))
      .finally(() => vivo && setCargando(false));
    return () => {
      vivo = false;
    };
  }, [toast]);

  const refrescar = async () => {
    setRefrescando(true);
    try {
      const e = await api.post<EstadoUtm>("/configuracion/utm/refrescar");
      setEstado(e);
      toast.exito("Valor de la UTM actualizado.");
    } catch {
      toast.error("No pudimos refrescar el valor de la UTM.");
    } finally {
      setRefrescando(false);
    }
  };

  return (
    <section className="rounded-2xl border border-line bg-white p-6 shadow-[0_1px_2px_rgba(12,26,51,0.04)]">
      <h2 className="font-display text-lg font-bold text-ink">
        Valor UTM (exposición a multas)
      </h2>
      <p className="mt-1.5 max-w-2xl text-[13.5px] leading-relaxed text-copy">
        Se usa para convertir a pesos la exposición a multas de la Dirección
        del Trabajo que se muestra en la encuesta, en los resultados y en los
        informes. Se consulta en vivo desde{" "}
        <a
          href="https://mindicador.cl"
          target="_blank"
          rel="noreferrer"
          className="font-semibold text-emerald-600 hover:underline"
        >
          mindicador.cl
        </a>{" "}
        y se guarda en caché por 12 horas: no hay que actualizarlo a mano cada
        mes.
      </p>

      {cargando ? (
        <p className="mt-5 text-[13.5px] text-muted">Cargando…</p>
      ) : estado ? (
        <div className="mt-5 flex flex-wrap items-end justify-between gap-4 rounded-xl border border-line bg-paper-2/40 p-5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
              Valor actual
            </p>
            <p className="mt-1 font-display text-2xl font-bold tabular-nums text-ink">
              {fmtCLP(estado.utmClp)}
            </p>
            <p className="mt-1.5 text-[12.5px] text-muted">
              Fuente:{" "}
              <span className="font-medium text-copy">
                {estado.fuente === "mindicador.cl"
                  ? "mindicador.cl"
                  : "valor de referencia (la API no respondió)"}
              </span>{" "}
              · Actualizado {fmtFecha(estado.actualizadoEn)}
            </p>
          </div>
          <button
            type="button"
            onClick={refrescar}
            disabled={refrescando}
            className="rounded-xl bg-emerald-600 px-4 py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-emerald-500 disabled:opacity-50"
          >
            {refrescando ? "Actualizando…" : "Actualizar ahora"}
          </button>
        </div>
      ) : (
        <p className="mt-5 text-[13.5px] text-red-600">
          No pudimos cargar el valor de la UTM.
        </p>
      )}
    </section>
  );
}
