import { AuthGuard } from "@/components/auth/AuthGuard";
import { SuiteTopbar } from "@/components/empresa/SuiteTopbar";
import { SidebarSuite } from "@/components/empresa/SidebarSuite";
import { RielSuite } from "@/components/empresa/RielSuite";

export default function EmpresaLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthGuard rol="EMPRESA">
      <div className="flex min-h-screen flex-col bg-paper">
        <SuiteTopbar />
        <div className="flex flex-1">
          <SidebarSuite />
          <main className="min-w-0 flex-1 px-6 py-8 sm:px-8">{children}</main>
          <RielSuite />
        </div>
      </div>
    </AuthGuard>
  );
}
