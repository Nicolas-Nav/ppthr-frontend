"use client";

import { useEffect, useRef } from "react";
import { registrarUso, type ModuloSuite } from "@/lib/registrarUso";

// Componente sin UI: al montarse, registra la apertura del módulo indicado
// (analítica de uso para el panel de Reportes). El ref evita el doble registro
// del modo estricto de React en desarrollo.
export default function RegistrarUso({ modulo }: { modulo: ModuloSuite }) {
  const registrado = useRef(false);

  useEffect(() => {
    if (registrado.current) return;
    registrado.current = true;
    registrarUso(modulo);
  }, [modulo]);

  return null;
}
