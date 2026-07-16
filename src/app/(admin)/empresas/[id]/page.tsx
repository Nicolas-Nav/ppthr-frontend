import { DetalleEmpresa } from "@/components/admin/DetalleEmpresa";

// En Next 16 params es una Promise (ver AGENTS.md). La página resuelve el id y
// se lo pasa al componente cliente, que hace el fetch con la sesión (JWT).
export default async function AdminEmpresaDetallePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <DetalleEmpresa empresaId={Number(id)} />;
}
