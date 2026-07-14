import { redirect } from "next/navigation";

// No hay landing: el punto de entrada del flujo es /diagnostico. La raíz
// redirige ahí (redirect() de App Router, del lado del servidor).
export default function RootPage() {
  redirect("/diagnostico");
}
