import { RestablecerPassword } from "@/components/auth/RestablecerPassword";

export default async function RestablecerPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <RestablecerPassword token={token} />;
}
