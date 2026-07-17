import { AdminHeader } from "@/components/admin/AdminHeader";
import { PanelReportes } from "@/components/admin/PanelReportes";

export default function AdminReportesPage() {
  return (
    <main className="flex flex-1 flex-col px-6 py-10 sm:px-10">
      <AdminHeader
        titulo="Reportes y estadísticas"
        descripcion="Indicadores agregados y anonimizados de todos los diagnósticos."
      />
      <PanelReportes />
    </main>
  );
}
