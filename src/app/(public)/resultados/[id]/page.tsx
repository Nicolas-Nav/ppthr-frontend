import { DashboardResultados } from "@/components/resultados/DashboardResultados";

export default async function ResultadosPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: diagnosticoId } = await params;

  return <DashboardResultados diagnosticoId={diagnosticoId} />;
}
