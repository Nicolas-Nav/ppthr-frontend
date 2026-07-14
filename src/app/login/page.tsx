"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Logo } from "@/components/brand/Logo";
import { api } from "@/lib/api";
import { guardarToken, decodificarPayload } from "@/lib/auth";

const inputCls =
  "mt-2 w-full rounded-xl border border-line bg-paper px-4 py-2.5 text-[15px] text-ink outline-none transition-colors focus:border-emerald-500";

export default function LoginPage() {
  const router = useRouter();
  const [correo, setCorreo] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function onSubmit(ev: React.FormEvent) {
    ev.preventDefault();
    setError(null);
    setEnviando(true);
    try {
      const { accessToken } = await api.post<{ accessToken: string }>(
        "/auth/login",
        { correo: correo.trim(), password },
      );
      guardarToken(accessToken);
      const payload = decodificarPayload(accessToken);
      router.replace(payload?.rol === "ADMIN" ? "/empresas" : "/marco-estrategico");
    } catch (err) {
      const motivo = err instanceof Error ? err.message : "";
      setError(
        motivo && !motivo.startsWith("Error ")
          ? motivo
          : "No pudimos iniciar sesión. Reintenta.",
      );
      setEnviando(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-paper px-6">
      <div className="dg-fade-up w-full max-w-sm">
        <div className="flex justify-center">
          <Logo height={44} />
        </div>
        <div className="mt-8 rounded-2xl border border-line bg-white p-7 shadow-sm">
          <p className="dg-eyebrow text-emerald-600">Acceso</p>
          <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-ink">
            Inicia sesión
          </h1>
          <p className="mt-1 text-[14px] text-muted">
            Para el panel de administración y la suite de empresas.
          </p>

          <form onSubmit={onSubmit} className="mt-6 space-y-5" noValidate>
            <div>
              <label
                htmlFor="correo"
                className="text-[14px] font-semibold text-ink"
              >
                Correo
              </label>
              <input
                id="correo"
                type="email"
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
                autoComplete="email"
                placeholder="tu@empresa.cl"
                className={inputCls}
              />
            </div>
            <div>
              <label
                htmlFor="password"
                className="text-[14px] font-semibold text-ink"
              >
                Contraseña
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                className={inputCls}
              />
            </div>

            {error && <p className="text-[13px] text-rose-600">{error}</p>}

            <button
              type="submit"
              disabled={enviando || !correo || !password}
              className="w-full rounded-xl bg-emerald-500 px-6 py-2.5 text-sm font-semibold text-navy-900 shadow-sm transition-colors hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {enviando ? "Ingresando…" : "Ingresar"}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
