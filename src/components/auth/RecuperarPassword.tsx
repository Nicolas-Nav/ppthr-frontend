"use client";

import { useState } from "react";
import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { api } from "@/lib/api";

// Pide el correo y dispara la recuperación. Siempre muestra el mismo mensaje
// de éxito, exista o no la cuenta — el backend tampoco lo revela (evita
// enumeración de cuentas registradas).
export function RecuperarPassword() {
  const [correo, setCorreo] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    try {
      await api.post("/usuarios/recuperar", { correo: correo.trim() });
    } catch {
      // Best-effort desde la perspectiva del usuario: igual mostramos éxito
      // (rate-limit u otro error de red no debería revelar nada distinto).
    } finally {
      setEnviando(false);
      setEnviado(true);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-12">
      <Logo height={34} />
      <h1 className="mt-8 font-display text-2xl font-bold tracking-tight text-ink">
        Recuperar contraseña
      </h1>

      {enviado ? (
        <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-6">
          <p className="text-[15px] font-semibold text-emerald-800">
            Si el correo está registrado, te enviamos un link para restablecer
            tu contraseña.
          </p>
          <p className="mt-1 text-[13px] leading-relaxed text-emerald-700">
            Revisa tu bandeja de entrada (y spam). El enlace vence en 1 hora.
          </p>
        </div>
      ) : (
        <>
          <p className="mt-2 text-[13px] leading-relaxed text-muted">
            Ingresa el correo de tu cuenta y te mandamos un link para definir
            una contraseña nueva.
          </p>
          <form onSubmit={onSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-[13px] font-semibold text-ink">
                Correo
              </label>
              <input
                type="email"
                required
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
                autoComplete="email"
                placeholder="tu@empresa.cl"
                className="mt-1 w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-[14px] text-ink outline-none focus:border-emerald-500"
              />
            </div>
            <button
              type="submit"
              disabled={enviando}
              className="w-full rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
            >
              {enviando ? "Enviando…" : "Enviar link de recuperación"}
            </button>
          </form>
        </>
      )}

      <p className="mt-4 text-center text-[12px] text-muted">
        <Link
          href="/login"
          className="font-semibold text-emerald-700 hover:underline"
        >
          Volver a iniciar sesión
        </Link>
      </p>
    </main>
  );
}
