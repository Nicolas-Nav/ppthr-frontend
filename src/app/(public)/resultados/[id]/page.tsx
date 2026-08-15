import { RedirigirAFragmento } from "@/components/auth/RedirigirAFragmento";

/** Compatibilidad con los correos ya enviados. Ver /encuesta/[id]. */
export default async function ResultadosLegacyPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <RedirigirAFragmento destino="/resultados" token={id} />;
}
