"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { Diagnostico } from "@/types";

export function useDiagnostico(token: string) {
  const [diagnostico, setDiagnostico] = useState<Diagnostico | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get<Diagnostico>(`/encuestas/${token}`)
      .then(setDiagnostico)
      .finally(() => setLoading(false));
  }, [token]);

  return { diagnostico, loading };
}
