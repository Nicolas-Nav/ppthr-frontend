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
        <div className="flex flex-1 flex-col bg-paper">{children}</div>
      </div>
    </AuthGuard>
  );
}
