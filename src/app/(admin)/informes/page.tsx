import { AdminHeader } from "@/components/admin/AdminHeader";
import { PanelInformes } from "@/components/admin/PanelInformes";

export default function AdminInformesPage() {
  return (
    <main className="flex flex-1 flex-col px-6 py-10 sm:px-10">
      <AdminHeader
        titulo="Informes"
        descripcion="Genera, activa y descarga los tres entregables (Ejecutivo, Hoja de Ruta y Carta Gantt) por diagnóstico."
      />
      <PanelInformes />
    </main>
  );
}
