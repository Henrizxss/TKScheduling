import { and, eq, gte, lte, sql } from "drizzle-orm";
import { ChevronLeft, ChevronRight, Download } from "lucide-react";
import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { BarraProgresso, ImprimirBtn, Stat } from "@/components/ui";
import { db } from "@/db";
import { agendamentos, transacoes } from "@/db/schema";
import { addDias, dataBR, diaCurto, hojeISO, inicioSemana, isISO } from "@/lib/dates";
import { seriesSemanais, somaPeriodo } from "@/lib/queries";
import { brl, cn, num } from "@/lib/utils";

export default async function Relatorios({ searchParams }: { searchParams: Promise<{ semana?: string }> }) {
  const sp = await searchParams;
  const hoje = hojeISO();
  const ini = inicioSemana(isISO(sp.semana) ? sp.semana! : hoje);
  const fim = addDias(ini, 6);

  const [trs, concl, ant, hist] = await Promise.all([
    db.select().from(transacoes).where(and(gte(transacoes.data, ini), lte(transacoes.data, fim))),
    db
      .select({ data: agendamentos.data, qtd: sql<number>`count(*)::int` })
      .from(agendamentos)
      .where(and(eq(agendamentos.status, "concluido"), gte(agendamentos.data, ini), lte(agendamentos.data, fim)))
      .groupBy(agendamentos.data),
    somaPeriodo(addDias(ini, -7), addDias(ini, -1)),
    seriesSemanais(8, ini),
  ]);

  const soma = (tipo: string, dia?: string) =>
    trs.filter((t) => t.tipo === tipo && (!dia || t.data === dia)).reduce((s, t) => s + num(t.valor), 0);
  const dias = Array.from({ length: 7 }, (_, i) => addDias(ini, i)).map((d) => ({
    d,
    atend: concl.find((c) => c.data === d)?.qtd ?? 0,
    ganhos: soma("ganho", d),
    gastos: soma("gasto", d),
  }));
  const ganhos = soma("ganho");
  const gastos = soma("gasto");
  const atendimentos = dias.reduce((s, d) => s + d.atend, 0);
  const delta = ant.ganhos > 0 ? ((ganhos - ant.ganhos) / ant.ganhos) * 100 : null;

  const porCategoria = new Map<string, number>();
  for (const t of trs.filter((x) => x.tipo === "gasto")) porCategoria.set(t.categoria, (porCategoria.get(t.categoria) ?? 0) + num(t.valor));
  const categorias = Array.from(porCategoria.entries()).sort((a, b) => b[1] - a[1]);

  const th = "px-3 py-2 text-right font-medium";
  const td = "px-3 py-2.5 text-right tabular-nums";

  return (
    <>
      <PageHeader titulo="Fechamento da semana" sub={`${dataBR(ini)} a ${dataBR(fim)}`}>
        <Link href={`/relatorios?semana=${addDias(ini, -7)}`} aria-label="Semana anterior" className="btn btn-ghost !px-2.5">
          <ChevronLeft size={18} />
        </Link>
        <Link href={`/relatorios?semana=${addDias(ini, 7)}`} aria-label="Próxima semana" className="btn btn-ghost !px-2.5">
          <ChevronRight size={18} />
        </Link>
        <a href={`/api/export?de=${ini}&ate=${fim}`} className="btn btn-ghost">
          <Download size={16} /> Baixar para Excel
        </a>
        <ImprimirBtn />
      </PageHeader>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Ganhos" value={ganhos} tone="pos" sub={delta === null ? undefined : `${delta >= 0 ? "+" : ""}${delta.toFixed(0)}% em relação à semana anterior`} />
        <Stat label="Gastos" value={gastos} tone="neg" />
        <Stat label="Lucro" value={ganhos - gastos} tone={ganhos - gastos >= 0 ? "pos" : "neg"} />
        <div className="card p-4 pl-5">
          <p className="muted text-sm">Carros atendidos</p>
          <p className="mt-1 font-display text-2xl font-semibold">{atendimentos}</p>
          <p className="muted mt-1 text-xs">{atendimentos ? `Ticket médio ${brl(ganhos / atendimentos)}` : "Sem atendimentos concluídos"}</p>
        </div>
      </section>

      <section className="card overflow-x-auto">
        <table className="w-full min-w-[520px] text-sm">
          <caption className="p-4 pb-2 text-left font-display text-lg font-semibold">Dia a dia</caption>
          <thead className="muted border-b border-ink/10 dark:border-white/10">
            <tr>
              <th className="px-3 py-2 text-left font-medium">Dia</th>
              <th className={th}>Carros</th>
              <th className={th}>Ganhos</th>
              <th className={th}>Gastos</th>
              <th className={th}>Saldo</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink/10 dark:divide-white/10">
            {dias.map((x) => (
              <tr key={x.d} className={cn(x.d === hoje && "bg-wax/10")}>
                <td className="px-3 py-2.5 capitalize">
                  {diaCurto(x.d)} <span className="muted">{dataBR(x.d).slice(0, 5)}</span>
                </td>
                <td className={td}>{x.atend}</td>
                <td className={cn(td, "text-emerald-700 dark:text-emerald-400")}>{brl(x.ganhos)}</td>
                <td className={cn(td, "text-red-700 dark:text-red-400")}>{brl(x.gastos)}</td>
                <td className={cn(td, "font-semibold")}>{brl(x.ganhos - x.gastos)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot className="border-t-2 border-ink/20 font-semibold dark:border-white/20">
            <tr>
              <td className="px-3 py-3">Total da semana</td>
              <td className={td}>{atendimentos}</td>
              <td className={td}>{brl(ganhos)}</td>
              <td className={td}>{brl(gastos)}</td>
              <td className={td}>{brl(ganhos - gastos)}</td>
            </tr>
          </tfoot>
        </table>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="card p-5">
          <h2 className="font-display text-lg font-semibold">Gastos da semana por categoria</h2>
          {categorias.length === 0 ? (
            <p className="muted mt-3 text-sm">Nenhum gasto nesta semana.</p>
          ) : (
            <ul className="mt-4 space-y-3.5">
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

        <div className="card overflow-x-auto print:hidden">
          <table className="w-full min-w-[360px] text-sm">
            <caption className="p-4 pb-2 text-left font-display text-lg font-semibold">Últimas 8 semanas</caption>
            <thead className="muted border-b border-ink/10 dark:border-white/10">
              <tr>
                <th className="px-3 py-2 text-left font-medium">Semana de</th>
                <th className={th}>Ganhos</th>
                <th className={th}>Gastos</th>
                <th className={th}>Lucro</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/10 dark:divide-white/10">
              {[...hist].reverse().map((h) => (
                <tr key={h.inicio} className={cn(h.inicio === ini && "bg-wax/10")}>
                  <td className="px-3 py-2.5">
                    <Link href={`/relatorios?semana=${h.inicio}`} className="underline-offset-2 hover:underline">
                      {h.semana}
                    </Link>
                  </td>
                  <td className={td}>{brl(h.ganhos)}</td>
                  <td className={td}>{brl(h.gastos)}</td>
                  <td className={cn(td, "font-semibold")}>{brl(h.lucro)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
