import { AdminHeader } from "@/components/admin/AdminHeader";
import { TablaEmpresas } from "@/components/admin/TablaEmpresas";

export default function AdminEmpresasPage() {
  return (
    <main className="flex flex-1 flex-col px-6 py-10 sm:px-10">
      <AdminHeader
        titulo="Empresas"
        descripcion="Todas las empresas que iniciaron el diagnóstico, con su estado y nivel de madurez."
      />
      <TablaEmpresas />
    </main>
  );
}
