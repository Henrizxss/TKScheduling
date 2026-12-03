import { PageHeader } from "@/components/page-header";
import { ImportarAgendamentos } from "@/components/importar-agendamentos";

export default function ImportarPage() {
  return (
    <>
      <PageHeader titulo="Importar Excel" sub="Traga seus agendamentos antigos para o sistema" />
      <ImportarAgendamentos />
    </>
  );
}
