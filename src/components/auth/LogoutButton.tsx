"use client";

import { useRouter } from "next/navigation";
import { borrarToken } from "@/lib/auth";

export function LogoutButton({ className }: { className?: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => {
        borrarToken();
        router.replace("/login");
      }}
      className={className}
    >
      Cerrar sesión
    </button>
  );
}
