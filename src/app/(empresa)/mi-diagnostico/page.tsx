import { MiDiagnostico } from "@/components/empresa/MiDiagnostico";
import RegistrarUso from "@/components/suite/RegistrarUso";

export default function MiDiagnosticoPage() {
  return (
    <>
      <RegistrarUso modulo="mi-diagnostico" />
      <MiDiagnostico />
    </>
  );
}
