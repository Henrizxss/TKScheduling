import { desc } from "drizzle-orm";
import { Plus } from "lucide-react";
import { salvarCliente } from "@/app/actions";
import { ClienteCampos, ClientesLista, type ClienteItem } from "@/components/clientes-lista";
import { PageHeader } from "@/components/page-header";
import { FormModal } from "@/components/ui";
import { db } from "@/db";
import { agendamentos, clientes } from "@/db/schema";
import { diffDias, hojeISO } from "@/lib/dates";
import { num } from "@/lib/utils";

export default async function Clientes() {
  const hoje = hojeISO();
  const [cls, ags] = await Promise.all([
    db.select().from(clientes).orderBy(clientes.nome),
    db.select().from(agendamentos).orderBy(desc(agendamentos.data), desc(agendamentos.hora)),
  ]);

  const itens: ClienteItem[] = cls.map((c) => {
    const meus = ags.filter((a) => a.clienteId === c.id);
    const feitos = meus.filter((a) => a.status === "concluido");
    const ultima = feitos[0]?.data ?? null;
    const carros = Array.from(new Set(meus.map((a) => [a.veiculo, a.placa].filter(Boolean).join(" ")).filter(Boolean)));
    return {
      id: c.id,
      nome: c.nome,
      telefone: c.telefone,
      observacoes: c.observacoes,
      visitas: feitos.length,
      total: feitos.reduce((s, a) => s + num(a.valor), 0),
      ultima,
      diasSem: ultima ? diffDias(hoje, ultima) : null,
      carros,
      historico: meus.slice(0, 20).map((a) => ({ id: a.id, data: a.data, servico: a.servicoNome, valor: num(a.valor), status: a.status, veiculo: a.veiculo })),
    };
  });

  return (
    <>
      <PageHeader titulo="Clientes" sub={`${itens.length} cadastrados`}>
        <FormModal trigger={<><Plus size={16} /> Novo cliente</>} triggerClass="btn btn-primary" title="Novo cliente" action={salvarCliente}>
          <ClienteCampos />
        </FormModal>
      </PageHeader>
      <ClientesLista itens={itens} />
    </>
  );
}
