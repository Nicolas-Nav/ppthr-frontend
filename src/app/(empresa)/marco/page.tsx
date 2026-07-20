import { MarcoEstrategico } from "@/components/marco/MarcoEstrategico";

// Marco Estratégico embebido dentro de la Suite (sin su propia barra superior;
// la de la Suite ya está). La página pública libre sigue en /marco-estrategico.
export default function MarcoModuloPage() {
  return <MarcoEstrategico embedded />;
}
