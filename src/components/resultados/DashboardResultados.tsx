// TODO: puntaje global + por dimensión, brechas y descarga del Informe Ejecutivo
export function DashboardResultados({ diagnosticoId }: { diagnosticoId: string }) {
  return (
    <main className="flex flex-1 flex-col p-8">
      <h1 className="text-2xl font-bold">Resultados</h1>
      <p className="text-sm text-zinc-500">Diagnóstico: {diagnosticoId}</p>
    </main>
  );
}
