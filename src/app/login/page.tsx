"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Logo } from "@/components/brand/Logo";
import { RadarDiagnostico } from "@/components/brand/RadarDiagnostico";
import { api } from "@/lib/api";
import { guardarToken, decodificarPayload } from "@/lib/auth";

const inputCls =
  "mt-2 w-full rounded-xl border border-line bg-white px-4 py-2.5 text-[15px] text-ink outline-none transition-colors focus:border-emerald-500";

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
      router.replace(
        payload?.rol === "ADMIN" ? "/empresas" : "/marco-estrategico",
      );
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
    <main className="min-h-screen lg:grid lg:grid-cols-[minmax(0,440px)_1fr]">
      {/* Panel de marca */}
      <aside className="relative overflow-hidden bg-navy-900 text-ondark lg:sticky lg:top-0 lg:h-screen">
        <div
          aria-hidden
          className="pointer-events-none absolute -left-24 bottom-10 h-[28rem] w-[28rem] rounded-full"
          style={{
            background:
              "radial-gradient(circle, rgba(34,185,138,0.18), transparent 66%)",
          }}
        />
        <div className="relative flex h-full flex-col justify-between px-8 py-10 sm:px-12 lg:py-16">
          <Link href="/diagnostico" aria-label="Ir al diagnóstico">
            <Logo variant="light" height={40} />
          </Link>

          <div className="py-14 lg:py-0">
            <h1 className="font-display text-3xl font-bold leading-[1.1] tracking-tight sm:text-4xl">
              Bienvenido de vuelta
            </h1>
            <p className="mt-6 max-w-sm text-[17px] leading-relaxed text-ondark-soft">
              Accede al panel de administración y a la suite de tu empresa: tu
              marco estratégico, informes y plan de acción.
            </p>

            <RadarDiagnostico
              tone="dark"
              className="mx-auto mt-12 w-full max-w-[240px]"
            />
          </div>

          <p className="max-w-xs text-[15px] leading-relaxed text-ondark-soft">
            ¿Aún no tienes cuenta? Se crea al contratar un plan después de tu
            diagnóstico.
          </p>
        </div>
      </aside>

      {/* Formulario */}
      <section className="flex items-center bg-paper px-6 py-14 sm:px-10 lg:px-20">
        <div className="dg-fade-up mx-auto w-full max-w-sm">
          <p className="dg-eyebrow text-emerald-600">Acceso</p>
          <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-ink">
            Inicia sesión
          </h2>
          <p className="mt-1 text-[14px] text-muted">
            Con el correo y la contraseña de tu cuenta.
          </p>

          <form onSubmit={onSubmit} className="mt-7 space-y-5" noValidate>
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
      </section>
    </main>
  );
}
