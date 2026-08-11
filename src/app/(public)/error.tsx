"use client";

import { PantallaError } from "@/components/ui/PantallaError";

export default function Error({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  return (
    <PantallaError
      error={error}
      reintentar={unstable_retry}
      descripcion="No pudimos mostrar esta página. Si estabas respondiendo el diagnóstico, tus respuestas quedaron guardadas: reintenta o vuelve a abrir el enlace de tu correo."
    />
  );
}
