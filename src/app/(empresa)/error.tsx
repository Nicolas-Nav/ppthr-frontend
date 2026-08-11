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
      descripcion="No pudimos mostrar esta sección de tu cuenta. Inténtalo de nuevo; si sigue fallando, cierra sesión y vuelve a entrar."
    />
  );
}
