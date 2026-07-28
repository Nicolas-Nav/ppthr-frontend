"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { LogoutButton } from "@/components/auth/LogoutButton";
import { api } from "@/lib/api";
import { sesionActiva } from "@/lib/auth";

interface ClienteSuiteResp {
  razonSocial: string | null;
  empresa: { razonSocial: string } | null;
}

// Barra superior de la Suite (navy). Muestra el nombre real de la empresa
// logueada (desde su ClienteSuite).
export function SuiteTopbar() {
  const [csId] = useState<number | null>(() =>
    typeof window === "undefined"
      ? null
      : (sesionActiva()?.clienteSuiteId ?? null),
  );
  const [empresa, setEmpresa] = useState<string | null>(null);

  useEffect(() => {
    if (!csId) return;
    let vivo = true;
    api
      .get<ClienteSuiteResp>(`/clientes-suite/${csId}`)
      .then((d) => {
        if (vivo) setEmpresa(d.razonSocial ?? d.empresa?.razonSocial ?? null);
      })
      .catch(() => {
        /* si falla, deja el badge vacío en vez de un nombre falso */
      });
    return () => {
      vivo = false;
    };
  }, [csId]);

  return (
    <header className="sticky top-0 z-30 flex items-center gap-4 border-b border-white/10 bg-navy-900 px-6 py-3 text-ondark">
      <div className="flex items-center gap-3">
        <Logo variant="light" height={28} />
        <span className="hidden h-6 w-px bg-white/15 sm:block" />
        <span className="hidden text-[11px] font-semibold uppercase tracking-[0.14em] text-emerald-300 sm:block">
          Suite RR.HH.
        </span>
      </div>

      {empresa && (
        <div className="ml-2 hidden items-center gap-2.5 rounded-xl border border-white/10 bg-white/5 py-1.5 pl-1.5 pr-3.5 md:flex">
          <span className="flex h-7 w-7 flex-none items-center justify-center rounded-lg bg-emerald-500/20 text-[12px] font-bold text-emerald-300">
            {empresa.trim().charAt(0).toUpperCase()}
          </span>
          <span className="flex flex-col leading-none">
            <span className="text-[9px] font-semibold uppercase tracking-wide text-ondark-soft">
              Mi empresa
            </span>
            <span className="mt-0.5 text-[13px] font-semibold text-ondark">
              {empresa}
            </span>
          </span>
        </div>
      )}

      <div className="ml-auto flex items-center gap-2">
        <Link
          href="/portada"
          className="rounded-lg border border-white/15 px-3 py-1.5 text-[13px] font-semibold text-ondark-soft transition-colors hover:bg-white/5 hover:text-ondark"
        >
          Portada
        </Link>
        <LogoutButton className="rounded-lg px-3 py-1.5 text-[13px] font-semibold text-ondark-soft transition-colors hover:bg-white/5 hover:text-ondark" />
      </div>
    </header>
  );
}
