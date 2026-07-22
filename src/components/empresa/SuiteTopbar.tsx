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
        <span className="hidden text-[11px] font-semibold uppercase tracking-[0.14em] text-ondark-soft sm:block">
          Gestión integral de personas
        </span>
      </div>

      {empresa && (
        <div className="ml-2 hidden items-center rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 md:flex">
          <span className="text-[10px] font-semibold uppercase tracking-wide text-ondark-soft">
            Empresa
          </span>
          <span className="ml-2 text-[13px] font-semibold text-ondark">
            {empresa}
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
