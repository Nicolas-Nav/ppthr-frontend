import { AuthGuard } from "@/components/auth/AuthGuard";

export default function EmpresaLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthGuard rol="EMPRESA">
      <div className="flex flex-1 flex-col">{children}</div>
    </AuthGuard>
  );
}
