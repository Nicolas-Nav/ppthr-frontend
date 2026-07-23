import { MarcoEstrategico } from "@/components/marco/MarcoEstrategico";

// Marco Estratégico embebido dentro de la Suite (sin su propia barra superior;
// la de la Suite ya está). Es solo para clientes con sesión: no hay página libre.
export default function MarcoModuloPage() {
  return <MarcoEstrategico embedded />;
}
