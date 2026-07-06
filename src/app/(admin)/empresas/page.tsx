import { TablaEmpresas } from "@/components/admin/TablaEmpresas";

export default function AdminEmpresasPage() {
  return (
    <main className="flex flex-1 flex-col p-8">
      <h1 className="text-2xl font-bold">Empresas</h1>
      <TablaEmpresas />
    </main>
  );
}
