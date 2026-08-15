import { RedirigirAFragmento } from "@/components/auth/RedirigirAFragmento";

/**
 * Compatibilidad con los correos ya enviados (H-01).
 *
 * Hasta ago-2026 el enlace era `/encuesta/<token>`. Al mover el token al
 * fragmento se borró esta ruta, y todos los correos que ya estaban en las
 * bandejas de los clientes pasaron a dar "esta página no existe". Esto los
 * rescata redirigiendo a la forma nueva.
 *
 * Se puede borrar cuando ya no queden enlaces viejos circulando: el token de
 * continuación caduca a los 90 días (H-05), así que a partir de **nov-2026**
 * esta ruta ya no rescata nada.
 */
export default async function EncuestaLegacyPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <RedirigirAFragmento destino="/encuesta" token={id} />;
}
