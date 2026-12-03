import { and, asc, eq, gt, gte, inArray, lt, lte, sql } from "drizzle-orm";
import { AlertTriangle, CalendarDays } from "lucide-react";
import Link from "next/link";
import { AgendamentoItem } from "@/components/agendamento-item";
import { SemanasChart } from "@/components/charts";
import { MetaCard } from "@/components/meta-card";
import { PageHeader } from "@/components/page-header";
import { Stat } from "@/components/ui";
import { db } from "@/db";
import { agendamentos } from "@/db/schema";
import { addDias, diaLongo, fimMes, fimSemana, hojeISO, inicioMes, inicioSemana, saudacao } from "@/lib/dates";
import { getMeta, seriesSemanais, somaPeriodo } from "@/lib/queries";
import { brl, num } from "@/lib/utils";

export default async function Dashboard() {
  const hoje = hojeISO();
  const iniSem = inicioSemana(hoje);
  const fimSem = fimSemana(hoje);
  const iniMes = inicioMes(hoje);
  const fimM = fimMes(hoje);

  const [semana, semanaAnt, mes, series, agHoje, proximos, topServ, pendentes, meta] = await Promise.all([
    somaPeriodo(iniSem, fimSem),
    somaPeriodo(addDias(iniSem, -7), addDias(iniSem, -1)),
    somaPeriodo(iniMes, fimM),
    seriesSemanais(8, hoje),
    db.select().from(agendamentos).where(eq(agendamentos.data, hoje)).orderBy(asc(agendamentos.hora)),
    db
      .select()
      .from(agendamentos)
      .where(and(gt(agendamentos.data, hoje), eq(agendamentos.status, "agendado")))
      .orderBy(asc(agendamentos.data), asc(agendamentos.hora))
      .limit(5),
    db
      .select({
        nome: agendamentos.servicoNome,
        qtd: sql<number>`count(*)::int`,
        total: sql<string>`coalesce(sum(${agendamentos.valor}), 0)`,
      })
      .from(agendamentos)
      .where(and(eq(agendamentos.status, "concluido"), gte(agendamentos.data, iniMes), lte(agendamentos.data, fimM)))
      .groupBy(agendamentos.servicoNome)
      .orderBy(sql`sum(${agendamentos.valor}) desc`)
      .limit(5),
    db
      .select({ qtd: sql<number>`count(*)::int` })
      .from(agendamentos)
      .where(and(lt(agendamentos.data, hoje), inArray(agendamentos.status, ["agendado", "em_andamento"]))),
    getMeta(),
  ]);

  const delta = semanaAnt.ganhos > 0 ? ((semana.ganhos - semanaAnt.ganhos) / semanaAnt.ganhos) * 100 : null;
  const deltaTxt = delta === null ? "Sem dados da semana passada" : `${delta >= 0 ? "+" : ""}${delta.toFixed(0)}% em relação à semana passada`;
  const recebidoHoje = agHoje.filter((a) => a.status === "concluido").reduce((s, a) => s + num(a.valor), 0);
  const atrasados = pendentes[0]?.qtd ?? 0;

  return (
    <>
      <PageHeader titulo={`${saudacao()}!`} sub={diaLongo(hoje)}>
        <Link href="/agenda" className="btn btn-primary">
          <CalendarDays size={16} /> Abrir agenda
        </Link>
      </PageHeader>

      {atrasados > 0 && (
        <Link
          href="/agenda"
          className="flex items-center gap-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-200"
        >
          <AlertTriangle size={18} className="shrink-0" />
          <span>
            {atrasados === 1 ? "1 agendamento de dias anteriores ainda não foi concluído ou cancelado." : `${atrasados} agendamentos de dias anteriores ainda não foram concluídos ou cancelados.`} Atualize o status para o caixa ficar certo.
          </span>
        </Link>
      )}

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Ganhos da semana" value={semana.ganhos} sub={deltaTxt} tone="pos" />
        <Stat label="Gastos da semana" value={semana.gastos} tone="neg" />
        <Stat label="Lucro da semana" value={semana.lucro} tone={semana.lucro >= 0 ? "pos" : "neg"} />
        <Stat label="Lucro do mês" value={mes.lucro} sub={`${brl(mes.ganhos)} ganhos, ${brl(mes.gastos)} gastos`} tone={mes.lucro >= 0 ? "pos" : "neg"} />
      </section>

      <section className="grid gap-6 lg:grid-cols-3">
        <div className="card lg:col-span-2">
          <div className="flex items-center justify-between p-4 pb-2">
            <div>
              <h2 className="font-display text-xl font-semibold">Hoje na loja</h2>
              <p className="muted text-sm">
                {agHoje.length} {agHoje.length === 1 ? "carro" : "carros"} - {brl(recebidoHoje)} já concluídos
              </p>
            </div>
          </div>
          {agHoje.length === 0 ? (
            <div className="p-8 text-center">
              <p className="font-medium">Nenhum agendamento para hoje.</p>
              <Link href="/agenda" className="btn btn-primary mt-3">Agendar um carro</Link>
            </div>
          ) : (
            <div className="divide-y divide-ink/10 dark:divide-white/10">
              {agHoje.map((a) => (
                <AgendamentoItem key={a.id} ag={a} />
              ))}
            </div>
          )}
        </div>

        <div className="space-y-6">
          <MetaCard meta={meta} atual={mes.ganhos} />
          <div className="card p-5">
            <h2 className="font-display text-lg font-semibold">Serviços mais vendidos no mês</h2>
            {topServ.length === 0 ? (
              <p className="muted mt-3 text-sm">Os serviços concluídos neste mês aparecem aqui.</p>
            ) : (
              <ul className="mt-3 space-y-2.5">
                {topServ.map((s) => (
                  <li key={s.nome} className="flex items-center justify-between gap-3 text-sm">
                    <span className="min-w-0 truncate">
                      {s.nome} <span className="muted">({s.qtd}x)</span>
                    </span>
                    <span className="font-semibold tabular-nums">{brl(num(s.total))}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-3">
        <div className="card p-5 lg:col-span-2">
          <h2 className="font-display text-xl font-semibold">Ganhos e gastos por semana</h2>
          <p className="muted mb-4 text-sm">Últimas 8 semanas</p>
          <SemanasChart dados={series} />
        </div>
        <div className="card">
          <h2 className="p-4 pb-1 font-display text-lg font-semibold">Próximos agendamentos</h2>
          {proximos.length === 0 ? (
            <p className="muted p-4 pt-1 text-sm">Nada marcado para os próximos dias.</p>
          ) : (
            <div className="divide-y divide-ink/10 dark:divide-white/10">
              {proximos.map((a) => (
                <AgendamentoItem key={a.id} ag={a} mostrarData />
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
