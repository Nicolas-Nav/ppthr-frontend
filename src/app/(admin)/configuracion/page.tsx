import { AdminHeader } from "@/components/admin/AdminHeader";
import { PanelConfiguracion } from "@/components/admin/PanelConfiguracion";

export default function AdminConfiguracionPage() {
  return (
    <main className="flex flex-1 flex-col px-6 py-10 sm:px-10">
      <AdminHeader
        titulo="Configuración"
        descripcion="Parámetros del sistema que no dependen del código."
      />
      <div className="mt-6">
        <PanelConfiguracion />
      </div>
    </main>
  );
}
