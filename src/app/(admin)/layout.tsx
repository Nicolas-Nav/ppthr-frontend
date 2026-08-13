import { AuthGuard } from "@/components/auth/AuthGuard";
import { Sidebar } from "@/components/layout/Sidebar";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthGuard rol="ADMIN">
      <div className="flex min-h-screen">
        <Sidebar />
        {/* min-w-0: un hijo flex tiene min-width:auto, o sea no se encoge por
            debajo del ancho de su contenido. Sin esto, el min-w de la tabla de
            Empresas ensancha la columna y hace que se desplace la página
            entera en vez de la tabla dentro de su propio overflow-x. */}
        <div className="flex min-w-0 flex-1 flex-col bg-paper">{children}</div>
      </div>
    </AuthGuard>
  );
}
