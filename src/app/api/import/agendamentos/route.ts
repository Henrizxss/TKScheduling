import { and, eq, inArray, like, sql } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { agendamentos, clientes, configuracoes, transacoes } from "@/db/schema";
import { lerSessao } from "@/lib/auth";
import { hojeISO } from "@/lib/dates";
import { lerPlanilhaAgendamentos, type LinhaExcelAgendamento } from "@/lib/excel-agendamentos";

export const dynamic = "force-dynamic";

const MAX_FILE_BYTES = 4 * 1024 * 1024;
const MAX_ROWS = 500;

type ConfiguracaoImportacao = {
  descricaoComo: "cliente" | "servico";
  clientePadrao: string;
  servicoPadrao: string;
  hora1: string;
  hora2: string;
};

type LoteImportacao = {
  id: string;
  status: "em_andamento" | "concluido" | "desfeito";
  criadoEm: string;
  importados: number;
  duplicados: number;
  agendamentoIds: number[];
  clienteIds: number[];
  desfeitoEm?: string;
};

const chaveUltimoLote = (usuarioId: number) => `excel_import_ultimo_${usuarioId}`;
const marcadorLote = (id: string) => `TKEXCELIMPORT-${id}`;

async function salvarLote(usuarioId: number, lote: LoteImportacao) {
  await db
    .insert(configuracoes)
    .values({ chave: chaveUltimoLote(usuarioId), valor: JSON.stringify(lote) })
    .onConflictDoUpdate({
      target: configuracoes.chave,
      set: { valor: JSON.stringify(lote) },
    });
}

async function obterLote(usuarioId: number): Promise<LoteImportacao | null> {
  const [registro] = await db
    .select({ valor: configuracoes.valor })
    .from(configuracoes)
    .where(eq(configuracoes.chave, chaveUltimoLote(usuarioId)));
  if (!registro) return null;

  const value: unknown = JSON.parse(registro.valor);
  if (!value || typeof value !== "object") throw new Error("Os dados do último lote de importação estão inválidos.");
  const lote = value as Record<string, unknown>;
  if (
    typeof lote.id !== "string" ||
    (lote.status !== "em_andamento" && lote.status !== "concluido" && lote.status !== "desfeito") ||
    typeof lote.criadoEm !== "string" ||
    typeof lote.importados !== "number" ||
    typeof lote.duplicados !== "number" ||
    !Array.isArray(lote.agendamentoIds) ||
    !Array.isArray(lote.clienteIds)
  ) {
    throw new Error("Os dados do último lote de importação estão inválidos.");
  }
  return {
    id: lote.id,
    status: lote.status,
    criadoEm: lote.criadoEm,
    importados: lote.importados,
    duplicados: lote.duplicados,
    agendamentoIds: lote.agendamentoIds.filter((id): id is number => Number.isSafeInteger(id) && id > 0),
    clienteIds: lote.clienteIds.filter((id): id is number => Number.isSafeInteger(id) && id > 0),
    ...(typeof lote.desfeitoEm === "string" ? { desfeitoEm: lote.desfeitoEm } : {}),
  };
}

function resumoLote(lote: LoteImportacao | null) {
  if (!lote) return null;
  return {
    status: lote.status,
    criadoEm: lote.criadoEm,
    importados: lote.importados,
    duplicados: lote.duplicados,
    desfeitoEm: lote.desfeitoEm ?? null,
  };
}

function dataValida(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function lerConfiguracao(value: unknown): ConfiguracaoImportacao | null {
  if (!value || typeof value !== "object") return null;
  const config = value as Record<string, unknown>;
  if (config.descricaoComo !== "cliente" && config.descricaoComo !== "servico") return null;
  if (typeof config.clientePadrao !== "string" || typeof config.servicoPadrao !== "string") return null;
  if (typeof config.hora1 !== "string" || typeof config.hora2 !== "string") return null;

  const clientePadrao = config.clientePadrao.trim().slice(0, 100);
  const servicoPadrao = config.servicoPadrao.trim().slice(0, 100);
  const hora1 = config.hora1;
  const hora2 = config.hora2;
  if (!clientePadrao || !servicoPadrao || !/^([01]\d|2[0-3]):[0-5]\d$/.test(hora1) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(hora2)) return null;

  return { descricaoComo: config.descricaoComo, clientePadrao, servicoPadrao, hora1, hora2 };
}

function lerLinhas(value: unknown): LinhaExcelAgendamento[] | null {
  if (!Array.isArray(value) || value.length === 0 || value.length > MAX_ROWS) return null;
  const rows: LinhaExcelAgendamento[] = [];

  for (const item of value) {
    if (!item || typeof item !== "object") return null;
    const row = item as Record<string, unknown>;
    if (
      !dataValida(row.data) ||
      (row.slot !== 1 && row.slot !== 2) ||
      typeof row.descricao !== "string" ||
      row.descricao.length > 160 ||
      typeof row.valor !== "number" ||
      !Number.isFinite(row.valor) ||
      row.valor < 0 ||
      row.valor > 99999999.99
    ) {
      return null;
    }

    rows.push({
      data: row.data,
      descricao: row.descricao.trim(),
      valor: row.valor,
      slot: row.slot,
      aba: typeof row.aba === "string" ? row.aba.slice(0, 31) : "",
      linha: Number.isSafeInteger(row.linha) && Number(row.linha) > 0 ? Number(row.linha) : 1,
    });
  }
  return rows;
}

function chaveAgendamento(row: { data: string; hora: string; clienteNome: string; servicoNome: string; valor: string | number }) {
  return [
    row.data,
    row.hora,
    row.clienteNome.trim().toLocaleLowerCase("pt-BR"),
    row.servicoNome.trim().toLocaleLowerCase("pt-BR"),
    Number(row.valor).toFixed(2),
  ].join("|");
}

export async function POST(req: NextRequest) {
  const sessao = await lerSessao();
  if (!sessao) return NextResponse.json({ error: "Faça login para importar a planilha." }, { status: 401 });

  if (req.nextUrl.searchParams.get("modo") === "desfazer") {
    const lote = await obterLote(sessao.id);
    if (!lote || lote.status === "desfeito") {
      return NextResponse.json({ error: "Não há um último lote disponível para desfazer." }, { status: 404 });
    }

    const marker = marcadorLote(lote.id);
    const agendamentosDoLote = lote.agendamentoIds.length
      ? await db
          .select({ id: agendamentos.id })
          .from(agendamentos)
          .where(inArray(agendamentos.id, lote.agendamentoIds))
      : await db
          .select({ id: agendamentos.id })
          .from(agendamentos)
          .where(like(agendamentos.observacoes, `%${marker}%`));
    const idsAgendamentos = agendamentosDoLote.map((agendamento) => agendamento.id);
    if (idsAgendamentos.length) await db.delete(agendamentos).where(inArray(agendamentos.id, idsAgendamentos));

    const clientesMarcados = await db
      .select({ id: clientes.id })
      .from(clientes)
      .where(like(clientes.observacoes, `%${marker}%`));
    const candidatosCliente = Array.from(new Set([...lote.clienteIds, ...clientesMarcados.map((cliente) => cliente.id)]));
    const clientesEmUso = candidatosCliente.length
      ? await db
          .select({ id: agendamentos.clienteId })
          .from(agendamentos)
          .where(inArray(agendamentos.clienteId, candidatosCliente))
      : [];
    const idsClientesEmUso = new Set(clientesEmUso.map((cliente) => cliente.id).filter((id): id is number => id !== null));
    const idsClientesRemover = candidatosCliente.filter((id) => !idsClientesEmUso.has(id));
    if (idsClientesRemover.length) await db.delete(clientes).where(inArray(clientes.id, idsClientesRemover));

    const desfeito: LoteImportacao = { ...lote, status: "desfeito", desfeitoEm: new Date().toISOString() };
    await salvarLote(sessao.id, desfeito);
    revalidatePath("/", "layout");
    return NextResponse.json({
      removidos: idsAgendamentos.length,
      clientesRemovidos: idsClientesRemover.length,
      ultimo: resumoLote(desfeito),
    });
  }

  if (req.nextUrl.searchParams.get("modo") === "previa") {
    const contentLength = Number(req.headers.get("content-length") ?? 0);
    if (contentLength > MAX_FILE_BYTES + 65536) {
      return NextResponse.json({ error: "O arquivo ultrapassa o limite beta de 4 MB." }, { status: 413 });
    }

    const formData = await req.formData();
    const file = formData.get("arquivo");
    if (!(file instanceof File) || !file.name.toLowerCase().endsWith(".xlsx")) {
      return NextResponse.json({ error: "Selecione um arquivo Excel .xlsx." }, { status: 400 });
    }
    if (file.size === 0 || file.size > MAX_FILE_BYTES) {
      return NextResponse.json({ error: "O arquivo está vazio ou ultrapassa o limite beta de 4 MB." }, { status: 413 });
    }

    try {
      const resultado = await lerPlanilhaAgendamentos(await file.arrayBuffer());
      return NextResponse.json(resultado);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Não foi possível ler essa planilha.";
      return NextResponse.json({ error: message }, { status: 400 });
    }
  }

  if (req.nextUrl.searchParams.get("modo") !== "importar") {
    return NextResponse.json({ error: "Modo de importação inválido." }, { status: 400 });
  }

  const contentLength = Number(req.headers.get("content-length") ?? 0);
  if (contentLength > 1024 * 1024) {
    return NextResponse.json({ error: "A prévia excedeu o tamanho permitido." }, { status: 413 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Não consegui validar a prévia. Analise o arquivo novamente." }, { status: 400 });
  }
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Prévia inválida. Analise o arquivo novamente." }, { status: 400 });
  }
  const payload = body as Record<string, unknown>;
  const linhas = lerLinhas(payload.linhas);
  const configuracao = lerConfiguracao(payload.configuracao);
  if (!linhas || !configuracao) {
    return NextResponse.json({ error: "Prévia ou configurações inválidas. Analise o arquivo novamente." }, { status: 400 });
  }

  const mapeados = linhas.map((linha) => {
    const hora = linha.slot === 1 ? configuracao.hora1 : configuracao.hora2;
    const clienteNome =
      configuracao.descricaoComo === "cliente" && linha.descricao
        ? linha.descricao
        : configuracao.clientePadrao;
    const servicoNome =
      configuracao.descricaoComo === "servico" && linha.descricao
        ? linha.descricao
        : configuracao.servicoPadrao;
    return {
      data: linha.data,
      hora,
      clienteNome,
      servicoNome,
      valor: linha.valor.toFixed(2),
    };
  });

  const datas = Array.from(new Set(mapeados.map((row) => row.data)));
  const existentes = await db
    .select({
      data: agendamentos.data,
      hora: agendamentos.hora,
      clienteNome: agendamentos.clienteNome,
      servicoNome: agendamentos.servicoNome,
      valor: agendamentos.valor,
    })
    .from(agendamentos)
    .where(inArray(agendamentos.data, datas));
  const chavesExistentes = new Set(existentes.map(chaveAgendamento));
  const chavesImportadas = new Set<string>();
  const novos = mapeados.filter((row) => {
    const key = chaveAgendamento(row);
    if (chavesExistentes.has(key) || chavesImportadas.has(key)) return false;
    chavesImportadas.add(key);
    return true;
  });

  if (!novos.length) return NextResponse.json({ importados: 0, duplicados: mapeados.length });

  const lote: LoteImportacao = {
    id: randomUUID(),
    status: "em_andamento",
    criadoEm: new Date().toISOString(),
    importados: 0,
    duplicados: mapeados.length - novos.length,
    agendamentoIds: [],
    clienteIds: [],
  };
  const marker = marcadorLote(lote.id);
  await salvarLote(sessao.id, lote);

  const nomesClientes = Array.from(
    new Set(novos.map((row) => row.clienteNome).filter((nome) => nome.toLocaleLowerCase("pt-BR") !== "cliente sem nome")),
  );
  const clientesExistentes = nomesClientes.length
    ? await db
        .select({ id: clientes.id, nome: clientes.nome })
        .from(clientes)
        .where(inArray(sql`lower(${clientes.nome})`, nomesClientes.map((nome) => nome.toLocaleLowerCase("pt-BR"))))
    : [];
  const clientesPorNome = new Map(clientesExistentes.map((cliente) => [cliente.nome.toLocaleLowerCase("pt-BR"), cliente.id]));
  const nomesNovos = nomesClientes.filter((nome) => !clientesPorNome.has(nome.toLocaleLowerCase("pt-BR")));
  if (nomesNovos.length) {
    const criados = await db
      .insert(clientes)
      .values(nomesNovos.map((nome) => ({ nome, observacoes: marker })))
      .returning({ id: clientes.id, nome: clientes.nome });
    for (const cliente of criados) clientesPorNome.set(cliente.nome.toLocaleLowerCase("pt-BR"), cliente.id);
    lote.clienteIds = criados.map((cliente) => cliente.id);
    await salvarLote(sessao.id, lote);
  }

  const hoje = hojeISO();
  const inseridos = await db
    .insert(agendamentos)
    .values(
      novos.map((row) => ({
        ...row,
        clienteId: clientesPorNome.get(row.clienteNome.toLocaleLowerCase("pt-BR")) ?? null,
        veiculo: null,
        placa: null,
        status: row.data < hoje ? "concluido" : "agendado",
        formaPagamento: null,
        observacoes: `Importado do Excel (beta). ${marker}`,
      })),
    )
    .returning({
      id: agendamentos.id,
      data: agendamentos.data,
      clienteNome: agendamentos.clienteNome,
      servicoNome: agendamentos.servicoNome,
      valor: agendamentos.valor,
      status: agendamentos.status,
    });
  lote.agendamentoIds = inseridos.map((agendamento) => agendamento.id);
  lote.importados = inseridos.length;
  await salvarLote(sessao.id, lote);

  const ganhos = inseridos.filter((agendamento) => agendamento.status === "concluido");
  if (ganhos.length) {
    await db.insert(transacoes).values(
      ganhos.map((agendamento) => ({
        tipo: "ganho",
        categoria: "Serviço",
        descricao: `${agendamento.servicoNome} - ${agendamento.clienteNome}`,
        valor: agendamento.valor,
        data: agendamento.data,
        formaPagamento: null,
        agendamentoId: agendamento.id,
      })),
    );
  }
  lote.status = "concluido";
  await salvarLote(sessao.id, lote);

  await db
    .update(agendamentos)
    .set({ observacoes: "Importado do Excel (beta)." })
    .where(and(inArray(agendamentos.id, lote.agendamentoIds), eq(agendamentos.observacoes, `Importado do Excel (beta). ${marker}`)));
  if (lote.clienteIds.length) {
    await db
      .update(clientes)
      .set({ observacoes: null })
      .where(and(inArray(clientes.id, lote.clienteIds), eq(clientes.observacoes, marker)));
  }
  revalidatePath("/", "layout");
  return NextResponse.json({
    importados: novos.length,
    duplicados: mapeados.length - novos.length,
    ultimo: resumoLote(lote),
  });
}

export async function GET(req: NextRequest) {
  const sessao = await lerSessao();
  if (!sessao) return NextResponse.json({ error: "Faça login para consultar a importação." }, { status: 401 });
  if (req.nextUrl.searchParams.get("modo") !== "ultimo") {
    return NextResponse.json({ error: "Modo de consulta inválido." }, { status: 400 });
  }
  return NextResponse.json({ ultimo: resumoLote(await obterLote(sessao.id)) });
}
