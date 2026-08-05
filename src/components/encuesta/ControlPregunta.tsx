"use client";

import { useState } from "react";
import { escalaNiveles } from "@/lib/modulos";
import type { GuardarRespuestaInput, PreguntaProgreso } from "@/types/encuesta";

interface Props {
  pregunta: PreguntaProgreso;
  onResponder: (campos: Omit<GuardarRespuestaInput, "preguntaId">) => void;
  deshabilitado?: boolean;
}

export function ControlPregunta({ pregunta, onResponder, deshabilitado }: Props) {
  // Sí / Parcial / No: se guarda como 5 / 3 / 1 en la escala 1–5.
  if (
    pregunta.tipoRespuesta === "ESCALA_1_5" &&
    pregunta.estiloEscala === "SI_PARCIAL_NO"
  ) {
    // El backend guarda Sí/Parcial/No como 5 / 3 / 0 en valorEscala.
    // Escala cálida sin rojo: emerald → ámbar → ámbar tostado.
    const opciones = [
      { valor: 5, label: "Sí", color: "#0f9168" },
      { valor: 3, label: "Parcial", color: "#C68A1A" },
      { valor: 0, label: "No", color: "#B45309" },
    ];
    return (
      <div className="flex flex-wrap gap-2">
        {opciones.map((o) => {
          const sel = pregunta.valorEscala === o.valor;
          return (
            <button
              type="button"
              key={o.valor}
              disabled={deshabilitado}
              onClick={() => onResponder({ valorEscala: o.valor })}
              style={sel ? { backgroundColor: o.color, borderColor: o.color } : undefined}
              className={`flex-1 rounded-xl border px-4 py-3 text-sm font-semibold transition-colors disabled:opacity-50 ${
                sel
                  ? "text-white"
                  : "border-line bg-white text-copy hover:border-emerald-300"
              }`}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    );
  }

  if (pregunta.tipoRespuesta === "ESCALA_1_5") {
    const coloresEscala: Record<number, string> = {
      1: "#78350F",
      2: "#B45309",
      3: "#C68A1A",
      4: "#22B98A",
      5: "#0f9168",
    };
    return (
      <div className="flex flex-wrap gap-2">
        {escalaNiveles.map((n) => {
          const sel = pregunta.valorEscala === n.valor;
          const color = coloresEscala[n.valor];
          return (
            <button
              type="button"
              key={n.valor}
              disabled={deshabilitado}
              onClick={() => onResponder({ valorEscala: n.valor })}
              style={sel ? { backgroundColor: color, borderColor: color } : undefined}
              className={`flex min-w-[88px] flex-1 flex-col items-center gap-1 rounded-xl border px-3 py-3 transition-colors disabled:opacity-50 ${
                sel
                  ? "text-white"
                  : "border-line bg-white text-copy hover:border-emerald-300"
              }`}
            >
              <span className="font-display text-lg font-bold tabular-nums">
                {n.valor}
              </span>
              <span
                className={`text-[11px] font-medium ${sel ? "text-white/90" : "text-muted"}`}
              >
                {n.nombre}
              </span>
            </button>
          );
        })}
      </div>
    );
  }

  if (pregunta.tipoRespuesta === "CUMPLIMIENTO") {
    // Sin rojo: Cumple emerald, No cumple ámbar tostado, N/A neutro.
    // "No aplica" se relabelea a "Parcial" en Cumplimiento Legal (pedido de
    // Patricio, ago-2026) — mismo valor NA guardado, se excluye igual del %
    // de la dimensión y de la multa (EncuestasService ya filtra NA de ambos
    // cálculos). Excepción: las preguntas 41 y 59 sí pueden no aplicar de
    // verdad (Ley de Inclusión Laboral solo rige desde 100 trabajadores),
    // así que mantienen "No aplica".
    const MANTIENEN_NO_APLICA = [
      "¿Se cumple la Ley de Inclusión Laboral (1% de trabajadores con discapacidad en empresas con +100 trab.)? (Ley 21.015)",
      "¿Realiza la comunicación electrónica anual de la Ley de Inclusión en Mi DT (antes del 31 de enero) y cuenta con gestor de inclusión certificado? (empresas 100+)",
    ];
    const labelNA = MANTIENEN_NO_APLICA.includes(pregunta.texto)
      ? "No aplica"
      : "Parcial";
    const opciones = [
      { v: "CUMPLE", label: "Cumple", on: "border-emerald-500 bg-emerald-500" },
      { v: "NO_CUMPLE", label: "No cumple", on: "border-amber-700 bg-amber-700" },
      { v: "NA", label: labelNA, on: "border-navy-700 bg-navy-700" },
    ] as const;
    return (
      <div className="flex flex-wrap gap-2">
        {opciones.map((o) => {
          const sel = pregunta.valorCumplimiento === o.v;
          return (
            <button
              type="button"
              key={o.v}
              disabled={deshabilitado}
              onClick={() => onResponder({ valorCumplimiento: o.v })}
              className={`flex-1 rounded-xl border px-4 py-3 text-sm font-semibold transition-colors disabled:opacity-50 ${
                sel
                  ? `${o.on} text-white`
                  : "border-line bg-white text-copy hover:border-emerald-300"
              }`}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    );
  }

  // FACTUAL
  if (pregunta.tipoFactual === "BOOLEANO") {
    // En "Dotación y estructura de RR.HH." la tercera opción es "Parcial" en
    // vez de "No aplica" (pedido de Patricio, ago-2026) — el resto de las
    // preguntas BOOLEANO del sistema (ej. "¿tiene sindicato?") no cambian.
    const esDotacionRrhh = pregunta.subarea === "Dotación y estructura de RR.HH.";
    const opciones = esDotacionRrhh
      ? [
          { v: "si", label: "Sí" },
          { v: "no", label: "No" },
          { v: "parcial", label: "Parcial" },
        ]
      : [
          { v: "si", label: "Sí" },
          { v: "no", label: "No" },
          { v: "na", label: "No aplica" },
        ];
    return (
      <div className="flex flex-wrap gap-2">
        {opciones.map((o) => {
          const sel = pregunta.valorFactual === o.v;
          return (
            <button
              type="button"
              key={o.v}
              disabled={deshabilitado}
              onClick={() => onResponder({ valorFactual: o.v })}
              className={`flex-1 rounded-xl border px-4 py-3 text-sm font-semibold transition-colors disabled:opacity-50 ${
                sel
                  ? "border-emerald-500 bg-emerald-500 text-white"
                  : "border-line bg-white text-copy hover:border-emerald-300"
              }`}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    );
  }

  if (pregunta.tipoFactual === "SELECCION") {
    return (
      <SelectFactual
        value={pregunta.valorFactual ?? ""}
        opciones={pregunta.opciones}
        deshabilitado={deshabilitado}
        onChange={(v) => onResponder({ valorFactual: v })}
      />
    );
  }

  // NUMERICO
  return (
    <NumericoFactual
      value={pregunta.valorFactual ?? ""}
      deshabilitado={deshabilitado}
      onCommit={(v) => onResponder({ valorFactual: v })}
    />
  );
}

function SelectFactual({
  value,
  opciones,
  deshabilitado,
  onChange,
}: {
  value: string;
  opciones: string[];
  deshabilitado?: boolean;
  onChange: (v: string) => void;
}) {
  return (
    <div className="relative max-w-sm">
      <select
        value={value}
        disabled={deshabilitado}
        onChange={(e) => onChange(e.target.value)}
        className={`w-full appearance-none rounded-xl border bg-white px-4 py-3 pr-10 text-[15px] outline-none transition-colors focus:border-emerald-500 disabled:opacity-50 ${
          value ? "border-line text-ink" : "border-line text-muted"
        }`}
      >
        <option value="" disabled>
          Selecciona una opción
        </option>
        {opciones.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
      <svg
        className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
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

function NumericoFactual({
  value,
  deshabilitado,
  onCommit,
}: {
  value: string;
  deshabilitado?: boolean;
  onCommit: (v: string) => void;
}) {
  const [local, setLocal] = useState(value);
  // Si cambia la prop `value` (otra respuesta), resincronizo el estado local
  // en render en vez de en un efecto (patrón recomendado por React).
  const [valuePrevio, setValuePrevio] = useState(value);
  if (value !== valuePrevio) {
    setValuePrevio(value);
    setLocal(value);
  }

  function commit() {
    const limpio = local.trim();
    if (limpio && limpio !== value) onCommit(limpio);
  }

  return (
    <input
      value={local}
      disabled={deshabilitado}
      onChange={(e) => setLocal(e.target.value.replace(/[^0-9]/g, ""))}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          commit();
        }
      }}
      inputMode="numeric"
      placeholder="Ingresa un número"
      className="w-40 rounded-xl border border-line bg-white px-4 py-3 text-[15px] text-ink outline-none transition-colors placeholder:text-muted focus:border-emerald-500 disabled:opacity-50"
    />
  );
}
