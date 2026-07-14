"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/brand/Logo";
import { LogoutButton } from "@/components/auth/LogoutButton";

const ITEMS = [
  { href: "/empresas", label: "Empresas" },
  { href: "/informes", label: "Informes" },
  { href: "/reportes", label: "Reportes" },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="sticky top-0 flex h-screen w-60 flex-none flex-col self-start bg-navy-900 text-ondark">
      <div className="px-6 py-7">
        <Logo variant="light" height={32} />
        <p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-ondark-soft">
          Administración
        </p>
      </div>

      <nav className="flex flex-1 flex-col gap-1 px-3">
        {ITEMS.map((item) => {
          const activo = pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                activo
                  ? "bg-emerald-500 text-navy-900"
                  : "text-ondark-soft hover:bg-white/5 hover:text-ondark"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-white/10 px-3 py-4">
        <LogoutButton className="w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium text-ondark-soft transition-colors hover:bg-white/5 hover:text-ondark" />
      </div>
    </aside>
  );
}
