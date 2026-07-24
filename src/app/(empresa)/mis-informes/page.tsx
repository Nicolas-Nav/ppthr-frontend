import { MisInformes } from "@/components/empresa/MisInformes";
import RegistrarUso from "@/components/suite/RegistrarUso";

export default function MisInformesPage() {
  return (
    <>
      <RegistrarUso modulo="mis-informes" />
      <MisInformes />
    </>
  );
}
