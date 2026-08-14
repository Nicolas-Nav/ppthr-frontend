"use client";

import { DashboardResultados } from "@/components/resultados/DashboardResultados";
import {
  EnlaceIncompleto,
  useTokenDelFragmento,
} from "@/components/auth/TokenDelFragmento";

// Igual que la encuesta: el token va tras '#' y no llega al servidor (H-01).
export default function ResultadosPage() {
  const token = useTokenDelFragmento();

  if (token === undefined) return null;
  if (token === null) return <EnlaceIncompleto que="ver tus resultados" />;
  return <DashboardResultados diagnosticoId={token} />;
}
