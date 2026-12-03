import { and, eq, gte, lte, sql } from "drizzle-orm";
import { db } from "@/db";
import { configuracoes, transacoes } from "@/db/schema";
import { addDias, dataBR, fimSemana, inicioSemana } from "./dates";
import { num } from "./utils";

export async function somaPeriodo(de: string, ate: string) {
  const rows = await db
    .select({ tipo: transacoes.tipo, total: sql<string>`coalesce(sum(${transacoes.valor}), 0)` })
    .from(transacoes)
    .where(and(gte(transacoes.data, de), lte(transacoes.data, ate)))
    .groupBy(transacoes.tipo);
  const ganhos = num(rows.find((r) => r.tipo === "ganho")?.total);
  const gastos = num(rows.find((r) => r.tipo === "gasto")?.total);
  return { ganhos, gastos, lucro: ganhos - gastos };
}

/** Totais semanais (segunda a domingo) das últimas `n` semanas, terminando na semana de `ref`. */
export async function seriesSemanais(n: number, ref: string) {
  const ini = addDias(inicioSemana(ref), -7 * (n - 1));
  const fim = fimSemana(ref);
  const rows = await db
    .select({ data: transacoes.data, tipo: transacoes.tipo, valor: transacoes.valor })
    .from(transacoes)
    .where(and(gte(transacoes.data, ini), lte(transacoes.data, fim)));
  const mapa = new Map<string, { ganhos: number; gastos: number }>();
  for (let i = 0; i < n; i++) mapa.set(addDias(ini, 7 * i), { ganhos: 0, gastos: 0 });
  for (const r of rows) {
    const e = mapa.get(inicioSemana(r.data));
    if (!e) continue;
    if (r.tipo === "ganho") e.ganhos += num(r.valor);
    else e.gastos += num(r.valor);
  }
  return Array.from(mapa.entries()).map(([inicio, v]) => ({
    inicio,
    semana: dataBR(inicio).slice(0, 5),
    ganhos: v.ganhos,
    gastos: v.gastos,
    lucro: v.ganhos - v.gastos,
  }));
}

export async function getMeta() {
  const [row] = await db.select().from(configuracoes).where(eq(configuracoes.chave, "meta_mensal"));
  return num(row?.valor);
}
