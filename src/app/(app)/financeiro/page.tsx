import { and, desc, gte, lte } from "drizzle-orm";
import { ChevronLeft, ChevronRight, Lock, Pencil, Plus } from "lucide-react";
import Link from "next/link";
import { excluirTransacao, salvarTransacao } from "@/app/actions";
import { PageHeader } from "@/components/page-header";
import { TransacaoCampos } from "@/components/transacao-campos";
import { BarraProgresso, DeleteButton, FormModal, Stat } from "@/components/ui";
import { db } from "@/db";
import { transacoes } from "@/db/schema";
import { addMeses, dataBR, fimMes, hojeISO, inicioMes, mesLabel } from "@/lib/dates";
import { brl, cn, num } from "@/lib/utils";

export default async function Financeiro({ searchParams }: { searchParams: Promise<{ mes?: string; tipo?: string }> }) {
  const sp = await searchParams;
  const hoje = hojeISO();
  const ref = sp.mes && /^\d{4}-\d{2}$/.test(sp.mes) ? `${sp.mes}-01` : inicioMes(hoje);
  const filtro = sp.tipo === "ganho" || sp.tipo === "gasto" ? sp.tipo : "todos";
  const mesAtual = ref.slice(0, 7);

  const todas = await db
    .select()
    .from(transacoes)
    .where(and(gte(transacoes.data, ref), lte(transacoes.data, fimMes(ref))))
    .orderBy(desc(transacoes.data), desc(transacoes.id));

  const ganhos = todas.filter((t) => t.tipo === "ganho").reduce((s, t) => s + num(t.valor), 0);
  const gastos = todas.filter((t) => t.tipo === "gasto").reduce((s, t) => s + num(t.valor), 0);
  const lista = filtro === "todos" ? todas : todas.filter((t) => t.tipo === filtro);

  const porCategoria = new Map<string, number>();
  for (const t of todas.filter((x) => x.tipo === "gasto")) porCategoria.set(t.categoria, (porCategoria.get(t.categoria) ?? 0) + num(t.valor));
  const categorias = Array.from(porCategoria.entries()).sort((a, b) => b[1] - a[1]);

  const link = (m: string, t: string) => `/financeiro?mes=${m}${t !== "todos" ? `&tipo=${t}` : ""}`;
  const filtros = [
    { id: "todos", label: "Tudo" },
    { id: "ganho", label: "Ganhos" },
    { id: "gasto", label: "Gastos" },
  ];

  return (
    <>
      <PageHeader titulo="Financeiro" sub={mesLabel(ref)}>
        <Link href={link(addMeses(ref, -1).slice(0, 7), filtro)} aria-label="Mês anterior" className="btn btn-ghost !px-2.5">
          <ChevronLeft size={18} />
        </Link>
        <Link href={link(addMeses(ref, 1).slice(0, 7), filtro)} aria-label="Próximo mês" className="btn btn-ghost !px-2.5">
          <ChevronRight size={18} />
        </Link>
        <FormModal trigger={<><Plus size={16} /> Novo lançamento</>} triggerClass="btn btn-primary" title="Novo lançamento" action={salvarTransacao}>
          <TransacaoCampos dataPadrao={hoje} />
        </FormModal>
      </PageHeader>

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Stat label="Ganhos do mês" value={ganhos} tone="pos" />
        <Stat label="Gastos do mês" value={gastos} tone="neg" />
        <Stat label="Lucro do mês" value={ganhos - gastos} tone={ganhos - gastos >= 0 ? "pos" : "neg"} />
      </section>

      <section className="grid gap-6 lg:grid-cols-3">
        <div className="card lg:col-span-2">
          <div className="flex gap-1.5 p-4 pb-2" role="tablist" aria-label="Filtrar lançamentos">
            {filtros.map((f) => (
              <Link
                key={f.id}
                href={link(mesAtual, f.id)}
                className={cn("chip !px-3 !py-1.5 text-sm", filtro === f.id ? "bg-ink text-white dark:bg-wax dark:text-ink" : "hover:bg-ink/5 dark:hover:bg-white/10")}
              >
                {f.label}
              </Link>
            ))}
          </div>
          {lista.length === 0 ? (
            <p className="muted p-8 text-center text-sm">Nenhum lançamento neste mês.</p>
          ) : (
            <ul className="divide-y divide-ink/10 dark:divide-white/10">
              {lista.map((t) => (
                <li key={t.id} className="flex items-center gap-3 p-4">
                  <span className="muted w-12 shrink-0 text-sm tabular-nums">{dataBR(t.data).slice(0, 5)}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{t.descricao || t.categoria}</p>
                    <p className="muted truncate text-xs">
                      {t.categoria}
                      {t.formaPagamento ? `, ${t.formaPagamento}` : ""}
                    </p>
                  </div>
                  <span className={cn("font-display font-semibold tabular-nums", t.tipo === "ganho" ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400")}>
                    {t.tipo === "ganho" ? "+" : "-"} {brl(num(t.valor))}
                  </span>
                  {t.agendamentoId ? (
                    <span title="Vem de um agendamento concluído. Para mudar, edite o agendamento." className="muted flex h-8 w-16 items-center justify-center">
                      <Lock size={14} />
                    </span>
                  ) : (
                    <span className="flex w-16 justify-end">
                      <FormModal trigger={<Pencil size={16} />} triggerClass="btn-icon" triggerLabel="Editar lançamento" title="Editar lançamento" action={salvarTransacao}>
                        <TransacaoCampos dataPadrao={hoje} inicial={t} />
                      </FormModal>
                      <DeleteButton action={excluirTransacao} id={t.id} texto="Excluir este lançamento?" />
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card h-fit p-5">
          <h2 className="font-display text-lg font-semibold">Para onde foi o dinheiro</h2>
          <p className="muted mb-4 text-sm">Gastos do mês por categoria</p>
          {categorias.length === 0 ? (
            <p className="muted text-sm">Nenhum gasto lançado.</p>
          ) : (
            <ul className="space-y-3.5">
              {categorias.map(([nome, valor]) => (
                <li key={nome}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span>{nome}</span>
                    <span className="font-medium tabular-nums">{brl(valor)}</span>
                  </div>
                  <BarraProgresso pct={gastos ? (valor / gastos) * 100 : 0} className="bg-red-400" />
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </>
  );
}
