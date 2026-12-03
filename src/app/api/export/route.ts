import { and, asc, gte, lte } from "drizzle-orm";
import type { NextRequest } from "next/server";
import { db } from "@/db";
import { transacoes } from "@/db/schema";
import { dataBR, isISO } from "@/lib/dates";
import { num } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const de = req.nextUrl.searchParams.get("de");
  const ate = req.nextUrl.searchParams.get("ate");
  if (!isISO(de) || !isISO(ate)) return new Response("Período inválido", { status: 400 });

  const rows = await db
    .select()
    .from(transacoes)
    .where(and(gte(transacoes.data, de!), lte(transacoes.data, ate!)))
    .orderBy(asc(transacoes.data), asc(transacoes.id));

  const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const linhas = [
    ["Data", "Tipo", "Categoria", "Descrição", "Forma de pagamento", "Valor"].join(";"),
    ...rows.map((r) =>
      [
        dataBR(r.data),
        r.tipo === "ganho" ? "Ganho" : "Gasto",
        esc(r.categoria),
        esc(r.descricao ?? ""),
        esc(r.formaPagamento ?? ""),
        num(r.valor).toFixed(2).replace(".", ","),
      ].join(";"),
    ),
  ];

  // BOM + ponto e vírgula: o Excel em português abre com acentos e colunas certas
  return new Response("\uFEFF" + linhas.join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="tk-financeiro-${de}_a_${ate}.csv"`,
    },
  });
}
