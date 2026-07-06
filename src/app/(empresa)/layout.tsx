// TODO: validar sesión de empresa (rol EMPRESA) antes de renderizar
export default function EmpresaLayout({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-1 flex-col">{children}</div>;
}
