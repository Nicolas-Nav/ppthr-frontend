import { ActivarCuenta } from "@/components/auth/ActivarCuenta";

export default async function ActivarPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <ActivarCuenta token={token} />;
}
