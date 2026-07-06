import { EncuestaModulos } from "@/components/encuesta/EncuestaModulos";

export default async function EncuestaPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: token } = await params;

  return <EncuestaModulos token={token} />;
}
