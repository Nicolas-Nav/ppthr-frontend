"use client";

import { PantallaError } from "@/components/ui/PantallaError";

// Red de seguridad de toda la app: atrapa cualquier error de render que no
// haya capturado antes el error.tsx de su grupo de rutas.
export default function Error({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  return <PantallaError error={error} reintentar={unstable_retry} />;
}
