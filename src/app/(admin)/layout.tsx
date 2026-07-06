import { Sidebar } from "@/components/layout/Sidebar";

// TODO: validar sesión de administrador (rol ADMIN) antes de renderizar
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-1">
      <Sidebar />
      <div className="flex flex-1 flex-col">{children}</div>
    </div>
  );
}
