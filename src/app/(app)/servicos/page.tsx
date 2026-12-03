import { asc } from "drizzle-orm";
import { Clock, Pencil, Plus } from "lucide-react";
import { alternarServico, excluirServico, salvarServico } from "@/app/actions";
import { Campo } from "@/components/campo";
import { PageHeader } from "@/components/page-header";
import { DeleteButton, FormModal } from "@/components/ui";
import { db } from "@/db";
import { servicos, type Servico } from "@/db/schema";
import { brl, cn, num } from "@/lib/utils";
import { InputMascarado } from "@/components/input-mascarado";

function Campos({ s }: { s?: Servico }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {s && <input type="hidden" name="id" value={s.id} />}
      <Campo label="Nome do serviço" className="sm:col-span-2">
        <input name="nome" required defaultValue={s?.nome ?? ""} className="input" placeholder="Ex.: Polimento técnico" />
      </Campo>
      <Campo label="Preço padrão (R$)">
        <InputMascarado name="preco" required inputMode="decimal" defaultValue={s ? String(s.preco) : ""} mascara="moeda" className="input" placeholder="0,00" />
      </Campo>
      <Campo label="Duração (minutos)">
        <input name="duracaoMin" type="number" min={5} step={5} defaultValue={s?.duracaoMin ?? 60} className="input" />
      </Campo>
    </div>
  );
}

export default async function Servicos() {
  const lista = await db.select().from(servicos).orderBy(asc(servicos.nome));
  return (
    <>
      <PageHeader titulo="Serviços" sub="Catálogo com preços. Ao agendar, o valor é preenchido sozinho.">
        <FormModal trigger={<><Plus size={16} /> Novo serviço</>} triggerClass="btn btn-primary" title="Novo serviço" action={salvarServico}>
          <Campos />
        </FormModal>
      </PageHeader>

      {lista.length === 0 ? (
        <div className="card p-10 text-center">
          <p className="font-medium">Nenhum serviço cadastrado.</p>
          <p className="muted mt-1 text-sm">Cadastre os serviços da loja ou rode <code>npm run db:seed</code> para criar exemplos.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {lista.map((s) => (
            <div key={s.id} className={cn("card flex flex-col p-5", !s.ativo && "opacity-60")}>
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-display text-lg font-semibold leading-snug">{s.nome}</h2>
                <div className="flex shrink-0">
                  <FormModal trigger={<Pencil size={16} />} triggerClass="btn-icon" triggerLabel="Editar serviço" title="Editar serviço" action={salvarServico}>
                    <Campos s={s} />
                  </FormModal>
                  <DeleteButton action={excluirServico} id={s.id} texto={`Excluir o serviço "${s.nome}"? Agendamentos antigos continuam salvos.`} />
                </div>
              </div>
              <p className="mt-3 font-display text-3xl font-semibold tabular-nums">{brl(num(s.preco))}</p>
              <p className="muted mt-1 flex items-center gap-1.5 text-sm">
                <Clock size={14} /> {s.duracaoMin >= 60 ? `${Math.floor(s.duracaoMin / 60)}h${s.duracaoMin % 60 ? String(s.duracaoMin % 60).padStart(2, "0") : ""}` : `${s.duracaoMin} min`}
              </p>
              <form action={alternarServico.bind(null, s.id)} className="mt-4">
                <button className="btn btn-ghost w-full">{s.ativo ? "Disponível: clique para pausar" : "Pausado: clique para ativar"}</button>
              </form>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
