"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { api } from "@/lib/api";
import { useToast } from "@/components/ui/Toast";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { PasswordStrengthHint } from "@/components/auth/PasswordStrengthHint";
import { passwordEsValida } from "@/lib/password";

interface DatosActivacion {
  nombre: string;
  correo: string;
}

export function ActivarCuenta({ token }: { token: string }) {
  const router = useRouter();
  const toast = useToast();
  const [datos, setDatos] = useState<DatosActivacion | null>(null);
  const [cargando, setCargando] = useState(true);
  const [tokenValido, setTokenValido] = useState(true);
  const [password, setPassword] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [listo, setListo] = useState(false);

  useEffect(() => {
    let vivo = true;
    api
      .getConToken<DatosActivacion>("/usuarios/activacion", token)
      .then((d) => {
        if (vivo) setDatos(d);
      })
      .catch(() => {
        if (vivo) setTokenValido(false);
      })
      .finally(() => {
        if (vivo) setCargando(false);
      });
    return () => {
      vivo = false;
    };
  }, [token]);

  async function activar(e: React.FormEvent) {
    e.preventDefault();
    if (!passwordEsValida(password)) {
      setError(
        "La contraseña debe tener al menos 8 caracteres, con mayúscula, minúscula y número.",
      );
      return;
    }
    if (password !== confirmar) {
      setError("Las contraseñas no coinciden.");
      return;
    }
    setEnviando(true);
    setError(null);
    try {
      await api.post("/usuarios/activar", { token, password });
      setListo(true);
      toast.exito("¡Cuenta activada! Ya puedes iniciar sesión.");
      setTimeout(() => router.push("/login"), 1800);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "No pudimos activar tu cuenta.",
      );
      setEnviando(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-12">
      <Logo height={34} />
      <h1 className="mt-8 font-display text-2xl font-bold tracking-tight text-ink">
        Activa tu cuenta
      </h1>

      {cargando && (
        <p className="mt-6 text-sm text-muted">Verificando tu invitación…</p>
      )}

      {!cargando && !tokenValido && (
        <div className="mt-6 rounded-2xl border border-line bg-white p-6">
          <p className="text-[15px] font-semibold text-ink">
            Esta invitación no es válida o ya expiró.
          </p>
          <p className="mt-1 text-[13px] leading-relaxed text-muted">
            Pídele a PPT HR Solutions que te envíe una nueva.
          </p>
        </div>
      )}

      {!cargando && tokenValido && listo && (
        <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-6">
          <p className="text-[15px] font-semibold text-emerald-800">
            ¡Cuenta activada! Te llevamos al inicio de sesión…
          </p>
        </div>
      )}

      {!cargando && tokenValido && !listo && datos && (
        <>
          <p className="mt-2 text-[13px] leading-relaxed text-muted">
            Hola {datos.nombre}. Define la contraseña para tu cuenta{" "}
            <span className="font-medium text-copy">{datos.correo}</span>.
          </p>
          <form onSubmit={activar} className="mt-6 space-y-4">
            <div>
              <label className="block text-[13px] font-semibold text-ink">
                Contraseña
              </label>
              <PasswordInput
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                className="mt-1 w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-[14px] text-ink outline-none focus:border-emerald-500"
                placeholder="Mínimo 8 caracteres"
              />
              <PasswordStrengthHint password={password} />
            </div>
            <div>
              <label className="block text-[13px] font-semibold text-ink">
                Repetir contraseña
              </label>
              <PasswordInput
                value={confirmar}
                onChange={(e) => setConfirmar(e.target.value)}
                autoComplete="new-password"
                className="mt-1 w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-[14px] text-ink outline-none focus:border-emerald-500"
              />
            </div>
            {error && <p className="text-[13px] text-rose-600">{error}</p>}
            <button
              type="submit"
              disabled={enviando}
              className="w-full rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
            >
              {enviando ? "Activando…" : "Activar cuenta"}
            </button>
          </form>
          <p className="mt-4 text-center text-[12px] text-muted">
            ¿Ya tienes cuenta?{" "}
            <Link
              href="/login"
              className="font-semibold text-emerald-700 hover:underline"
            >
              Inicia sesión
            </Link>
          </p>
        </>
      )}
    </main>
  );
}
