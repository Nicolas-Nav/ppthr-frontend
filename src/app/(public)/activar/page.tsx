"use client";

import { ActivarCuenta } from "@/components/auth/ActivarCuenta";
import {
  EnlaceIncompleto,
  useTokenDelFragmento,
} from "@/components/auth/TokenDelFragmento";

// Igual que restablecer: el token va tras '#' y nunca llega al servidor (H-01).
export default function ActivarPage() {
  const token = useTokenDelFragmento();

  if (token === undefined) return null;
  if (token === null) return <EnlaceIncompleto que="activar tu cuenta" />;
  return <ActivarCuenta token={token} />;
}
