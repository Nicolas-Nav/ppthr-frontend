"use client";

// TODO: renderizar los 8 módulos, preguntas condicionales y guardado automático por pregunta
export function EncuestaModulos({ token }: { token: string }) {
  return (
    <main className="flex flex-1 flex-col p-8">
      <h1 className="text-2xl font-bold">Diagnóstico de Madurez</h1>
      <p className="text-sm text-zinc-500">Token: {token}</p>
    </main>
  );
}
