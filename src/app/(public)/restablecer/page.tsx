"use client";

import { RestablecerPassword } from "@/components/auth/RestablecerPassword";
import {
  EnlaceIncompleto,
  useTokenDelFragmento,
} from "@/components/auth/TokenDelFragmento";

// El token llega en el fragmento (…/restablecer#<token>), que el navegador no
// manda al servidor (H-01). Por eso esta página es de cliente: en el servidor
// el fragmento sencillamente no existe.
export default function RestablecerPage() {
  const token = useTokenDelFragmento();

  if (token === undefined) return null; // leyendo el fragmento
  if (token === null) return <EnlaceIncompleto que="cambiar tu contraseña" />;
  return <RestablecerPassword token={token} />;
}
