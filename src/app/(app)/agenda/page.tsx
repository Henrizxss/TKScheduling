import { and, asc, eq, gte, lte, sql } from "drizzle-orm";
import { CalendarClock, ChevronLeft, ChevronRight, Pencil, Plus } from "lucide-react";
import Link from "next/link";
import { AgendamentoCampos } from "@/components/agendamento-campos";
import { AgendamentoItem } from "@/components/agendamento-item";
import { PageHeader } from "@/components/page-header";
import { DeleteButton, FormModal } from "@/components/ui";
import { db } from "@/db";
import { agendamentos, clientes, servicos } from "@/db/schema";
import { addDias, diaCurto, diaLongo, hojeISO, inicioSemana, isISO } from "@/lib/dates";
import { excluirAgendamento, salvarAgendamento } from "@/app/actions";
import { brl, cn, num } from "@/lib/utils";

export default async function Agenda({ searchParams }: { searchParams: Promise<{ data?: string }> }) {
  const sp = await searchParams;
  const hoje = hojeISO();
  const data = isISO(sp.data) ? sp.data! : hoje;
  const iniSem = inicioSemana(data);

  const [lista, catalogo, listaClientes, contagem] = await Promise.all([
    db.select().from(agendamentos).where(eq(agendamentos.data, data)).orderBy(asc(agendamentos.hora)),
    db.select().from(servicos).where(eq(servicos.ativo, true)).orderBy(asc(servicos.nome)),
    db.select().from(clientes).orderBy(asc(clientes.nome)),
    db
      .select({ data: agendamentos.data, qtd: sql<number>`count(*)::int` })
      .from(agendamentos)
      .where(and(gte(agendamentos.data, iniSem), lte(agendamentos.data, addDias(iniSem, 6))))
      .groupBy(agendamentos.data),
  ]);

  const servicosProps = catalogo.map((s) => ({ nome: s.nome, preco: num(s.preco) }));
  const clientesProps = listaClientes.map((c) => ({ nome: c.nome, telefone: c.telefone }));
  const validos = lista.filter((a) => a.status !== "cancelado");
  const previsto = validos.reduce((s, a) => s + num(a.valor), 0);
  const concluido = lista.filter((a) => a.status === "concluido").reduce((s, a) => s + num(a.valor), 0);
  const dias = Array.from({ length: 7 }, (_, i) => addDias(iniSem, i));

  return (
    <>
      <PageHeader titulo="Agenda" sub={diaLongo(data)}>
        <Link href={`/agenda?data=${addDias(data, -1)}`} aria-label="Dia anterior" className="btn btn-ghost !px-2.5">
          <ChevronLeft size={18} />
        </Link>
        <Link href="/agenda" className={cn("btn btn-ghost", data === hoje && "pointer-events-none opacity-50")}>
          Hoje
        </Link>
        <Link href={`/agenda?data=${addDias(data, 1)}`} aria-label="Próximo dia" className="btn btn-ghost !px-2.5">
          <ChevronRight size={18} />
        </Link>
        <FormModal trigger={<><Plus size={16} /> Novo agendamento</>} triggerClass="btn btn-primary" title="Novo agendamento" action={salvarAgendamento} submitLabel="Agendar">
          <AgendamentoCampos servicos={servicosProps} clientes={clientesProps} dataPadrao={data} />
        </FormModal>
      </PageHeader>

      <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
        {dias.map((d) => {
          const qtd = contagem.find((c) => c.data === d)?.qtd ?? 0;
          const sel = d === data;
          return (
            <Link
              key={d}
              href={`/agenda?data=${d}`}
              aria-current={sel ? "date" : undefined}
              className={cn(
                "card flex flex-col items-center py-2.5 transition",
                sel ? "!border-ink !bg-ink text-white dark:!border-wax dark:!bg-wax dark:text-ink" : "hover:border-ink/30 dark:hover:border-white/30",
              )}
            >
              <span className={cn("text-xs capitalize", sel ? "opacity-80" : "muted")}>{diaCurto(d)}</span>
              <span className="font-display text-xl font-semibold leading-tight">{d.slice(8)}</span>
              <span className={cn("mt-0.5 text-[11px] font-medium", qtd === 0 && "opacity-0", d === hoje && !sel && "text-steel")}>{qtd} {qtd === 1 ? "carro" : "carros"}</span>
            </Link>
          );
        })}
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="card p-3 sm:p-4">
          <p className="muted text-xs sm:text-sm">Agendamentos</p>
          <p className="font-display text-xl font-semibold sm:text-2xl">{validos.length}</p>
        </div>
        <div className="card p-3 sm:p-4">
          <p className="muted text-xs sm:text-sm">Valor previsto</p>
          <p className="font-display text-xl font-semibold tabular-nums sm:text-2xl">{brl(previsto)}</p>
        </div>
        <div className="card p-3 sm:p-4">
          <p className="muted text-xs sm:text-sm">Já concluído</p>
          <p className="font-display text-xl font-semibold tabular-nums text-emerald-600 dark:text-emerald-400 sm:text-2xl">{brl(concluido)}</p>
        </div>
      </div>

      {lista.length === 0 ? (
        <div className="card flex flex-col items-center p-10 text-center">
          <CalendarClock size={32} className="muted" />
          <p className="mt-3 font-medium">Nenhum carro agendado neste dia.</p>
          <p className="muted text-sm">Use o botão "Novo agendamento" para marcar o primeiro.</p>
        </div>
      ) : (
        <div className="card divide-y divide-ink/10 dark:divide-white/10">
          {lista.map((a) => (
            <AgendamentoItem
              key={a.id}
              ag={a}
              acoes={
                <>
                  <FormModal trigger={<Pencil size={16} />} triggerClass="btn-icon" triggerLabel="Editar agendamento" title="Editar agendamento" action={salvarAgendamento}>
                    <AgendamentoCampos servicos={servicosProps} clientes={clientesProps} dataPadrao={data} inicial={a} />
                  </FormModal>
                  <DeleteButton action={excluirAgendamento} id={a.id} texto="Excluir este agendamento? O ganho dele também será removido." />
                </>
              }
            />
          ))}
        </div>
      )}
    </>
  );
}
