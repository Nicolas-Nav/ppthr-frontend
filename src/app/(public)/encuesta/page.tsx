"use client";

import { EncuestaModulos } from "@/components/encuesta/EncuestaModulos";
import {
  EnlaceIncompleto,
  useTokenDelFragmento,
} from "@/components/auth/TokenDelFragmento";

// El token va en el fragmento (…/encuesta#<token>), que el navegador no manda
// al servidor (H-01). Antes iba en la ruta y quedaba en los logs de petición de
// Cloud Run, donde daba acceso al diagnóstico completo de la empresa.
export default function EncuestaPage() {
  const token = useTokenDelFragmento();

  if (token === undefined) return null;
  if (token === null) return <EnlaceIncompleto que="abrir tu diagnóstico" />;
  return <EncuestaModulos token={token} />;
}
