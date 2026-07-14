import { AdminHeader } from "@/components/admin/AdminHeader";

export default function AdminReportesPage() {
  return (
    <main className="flex flex-1 flex-col px-6 py-10 sm:px-10">
      <AdminHeader
        titulo="Reportes y estadísticas"
        descripcion="Indicadores agregados y anonimizados de todos los diagnósticos."
      />
      <p className="mt-8 text-sm text-muted">En construcción.</p>
    </main>
  );
}
