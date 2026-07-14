import { AdminHeader } from "@/components/admin/AdminHeader";

export default function AdminInformesPage() {
  return (
    <main className="flex flex-1 flex-col px-6 py-10 sm:px-10">
      <AdminHeader
        titulo="Informes"
        descripcion="Activa y descarga los tres entregables (Ejecutivo, Hoja de Ruta y Carta Gantt) por diagnóstico."
      />
      <p className="mt-8 text-sm text-muted">En construcción.</p>
    </main>
  );
}
