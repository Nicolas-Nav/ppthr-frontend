"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Logo } from "@/components/brand/Logo";
import { AccesoSuite } from "@/components/brand/AccesoSuite";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { api } from "@/lib/api";
import { guardarSesion, type SesionPayload } from "@/lib/auth";

const inputCls =
  "mt-2 w-full rounded-xl border border-line bg-white px-4 py-2.5 text-[15px] text-ink outline-none transition-colors focus:border-emerald-500";

export default function LoginPage() {
  const router = useRouter();
  const [correo, setCorreo] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  // Segundo paso: las cuentas de administración piden un código que llega al
  // correo. Las de empresa entran de una vez.
  const [pideCodigo, setPideCodigo] = useState(false);
  const [codigo, setCodigo] = useState("");

  type Respuesta = {
    usuario?: SesionPayload;
    csrfToken?: string | null;
    mfaRequerido?: boolean;
  };

  function entrar(datos: Respuesta) {
    if (!datos.usuario) return;
    guardarSesion(datos.usuario, datos.csrfToken ?? null);
    router.replace(datos.usuario.rol === "ADMIN" ? "/empresas" : "/portada");
  }

  function mostrarError(err: unknown, porDefecto: string) {
    const motivo = err instanceof Error ? err.message : "";
    setError(motivo && !motivo.startsWith("Error ") ? motivo : porDefecto);
    setEnviando(false);
  }

  async function onSubmit(ev: React.FormEvent) {
    ev.preventDefault();
    setError(null);
    setEnviando(true);
    try {
      // El backend ya no devuelve el token: lo pone en una cookie HttpOnly y
      // en el cuerpo solo manda con quién estamos hablando y el token CSRF.
      const datos = await api.post<Respuesta>("/auth/login", {
        correo: correo.trim(),
        password,
      });
      if (datos.mfaRequerido) {
        setPideCodigo(true);
        setEnviando(false);
        return;
      }
      entrar(datos);
    } catch (err) {
      mostrarError(err, "No pudimos iniciar sesión. Reintenta.");
    }
  }

  async function onVerificar(ev: React.FormEvent) {
    ev.preventDefault();
    setError(null);
    setEnviando(true);
    try {
      const datos = await api.post<Respuesta>("/auth/mfa/verificar", {
        correo: correo.trim(),
        codigo: codigo.trim(),
      });
      entrar(datos);
    } catch (err) {
      mostrarError(err, "El código no es válido o ya venció.");
    }
  }

  async function reenviarCodigo() {
    setError(null);
    setCodigo("");
    setEnviando(true);
    try {
      await api.post<Respuesta>("/auth/login", {
        correo: correo.trim(),
        password,
      });
      setEnviando(false);
    } catch (err) {
      mostrarError(err, "No pudimos reenviar el código.");
    }
  }

  return (
    <main className="min-h-screen lg:grid lg:grid-cols-[minmax(0,600px)_1fr]">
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
            <h1 className="font-display text-4xl font-bold leading-[1.1] tracking-tight sm:text-5xl">
              Bienvenido de vuelta
            </h1>
            <p className="mt-6 max-w-md text-[18px] leading-relaxed text-ondark-soft">
              Accede al panel de administración y a la suite de tu empresa: tu
              marco estratégico, informes y plan de acción.
            </p>

            <AccesoSuite
              tone="dark"
              className="mx-auto mt-12 w-full max-w-[320px]"
            />
          </div>

          <p className="max-w-xs text-[15px] leading-relaxed text-ondark-soft">
            ¿Aún no tienes cuenta? Se crea al contratar un plan después de tu
            diagnóstico. Si ya te invitamos, revisa tu correo: la contraseña la
            defines desde ese enlace.
          </p>
        </div>
      </aside>

      {/* Formulario */}
      <section className="flex items-center justify-center bg-paper px-6 py-14 sm:px-10 lg:px-20">
        <div className="dg-fade-up mx-auto w-full max-w-sm">
          {pideCodigo ? (
            <>
              <p className="dg-eyebrow text-emerald-600">Verificación</p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-ink">
                Revisa tu correo
              </h2>
              <p className="mt-1 text-[14px] text-muted">
                Enviamos un código de 6 dígitos a{" "}
                <strong className="text-ink">{correo.trim()}</strong>. Vence en
                10 minutos.
              </p>

              <form
                onSubmit={onVerificar}
                className="mt-7 space-y-5"
                noValidate
              >
                <div>
                  <label
                    htmlFor="codigo"
                    className="text-[14px] font-semibold text-ink"
                  >
                    Código
                  </label>
                  <input
                    id="codigo"
                    // `inputMode` numérico para que el móvil abra el teclado de
                    // números, pero type="text": con type="number" el navegador
                    // se come los ceros a la izquierda, y el código los tiene.
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    value={codigo}
                    onChange={(e) =>
                      setCodigo(e.target.value.replace(/\D/g, ""))
                    }
                    placeholder="000000"
                    className={`${inputCls} text-center text-[22px] tracking-[0.4em]`}
                  />
                </div>

                {error && <p className="text-[13px] text-rose-600">{error}</p>}

                <button
                  type="submit"
                  disabled={enviando || codigo.length !== 6}
                  className="w-full rounded-xl bg-emerald-500 px-6 py-2.5 text-sm font-semibold text-navy-900 shadow-sm transition-colors hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {enviando ? "Verificando…" : "Verificar"}
                </button>

                <div className="flex items-center justify-between text-[13px]">
                  <button
                    type="button"
                    onClick={() => void reenviarCodigo()}
                    disabled={enviando}
                    className="font-medium text-emerald-700 hover:underline disabled:opacity-50"
                  >
                    Reenviar código
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPideCodigo(false);
                      setCodigo("");
                      setError(null);
                    }}
                    className="text-muted hover:underline"
                  >
                    Usar otra cuenta
                  </button>
                </div>
              </form>
            </>
          ) : (
            <>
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
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="password"
                      className="text-[14px] font-semibold text-ink"
                    >
                      Contraseña
                    </label>
                    <Link
                      href="/recuperar"
                      className="text-[13px] font-medium text-emerald-700 hover:underline"
                    >
                      ¿Olvidaste tu contraseña?
                    </Link>
                  </div>
                  <PasswordInput
                    id="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                    className={inputCls}
                  />
                </div>

                {error && <p className="text-[13px] text-rose-600">{error}</p>}

                <button
                  type="submit"
                  disabled={enviando}
                  className="w-full rounded-xl bg-emerald-500 px-6 py-2.5 text-sm font-semibold text-navy-900 shadow-sm transition-colors hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {enviando ? "Ingresando…" : "Ingresar"}
                </button>
              </form>
            </>
          )}
        </div>
      </section>
    </main>
  );
}
