"use server";

import { and, eq, gt, isNull, sql } from "drizzle-orm";
import { randomBytes } from "node:crypto";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { agendamentos, clientes, configuracoes, convites, servicos, transacoes, usuarios } from "@/db/schema";
import { criarSessao, encerrarSessao, lerSessao } from "@/lib/auth";
import { hojeISO, isISO } from "@/lib/dates";
import { hashSenha, hashToken, verificarSenha } from "@/lib/password";
import { STATUS_KEYS } from "@/lib/utils";

/* ---------- helpers ---------- */
const txt = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const opt = (fd: FormData, k: string) => txt(fd, k) || null;
const idDe = (fd: FormData) => Number(fd.get("id")) || null;
const atualizar = () => revalidatePath("/", "layout");

function dinheiro(s: string) {
  let t = s.replace(/[^\d.,-]/g, "");
  if (t.includes(",")) t = t.replace(/\./g, "").replace(",", ".");
  const n = Number(t);
  return (Number.isFinite(n) ? Math.max(n, 0) : 0).toFixed(2);
}

async function garantirCliente(nome: string, telefone: string | null) {
  if (!nome) return null;
  const [existente] = await db
    .select()
    .from(clientes)
    .where(sql`lower(${clientes.nome}) = ${nome.toLowerCase()}`)
    .limit(1);
  if (existente) {
    if (telefone && !existente.telefone) await db.update(clientes).set({ telefone }).where(eq(clientes.id, existente.id));
    return existente.id;
  }
  const [novo] = await db.insert(clientes).values({ nome, telefone }).returning({ id: clientes.id });
  return novo.id;
}

/** Mantém o ganho em "transacoes" igual ao estado do agendamento: só existe se estiver concluído. */
async function sincronizarGanho(id: number) {
  const [ag] = await db.select().from(agendamentos).where(eq(agendamentos.id, id));
  await db.delete(transacoes).where(eq(transacoes.agendamentoId, id));
  if (ag && ag.status === "concluido") {
    await db.insert(transacoes).values({
      tipo: "ganho",
      categoria: "Serviço",
      descricao: `${ag.servicoNome} - ${ag.clienteNome}`,
      valor: ag.valor,
      data: ag.data,
      formaPagamento: ag.formaPagamento,
      agendamentoId: id,
    });
  }
}

/* ---------- autenticação ---------- */
export async function entrar(_prev: string | null, fd: FormData): Promise<string | null> {
  const email = txt(fd, "email").toLowerCase();
  const senha = String(fd.get("senha") ?? "");
  const [usuario] = await db.select().from(usuarios).where(eq(usuarios.email, email)).limit(1);
  if (!usuario || !(await verificarSenha(senha, usuario.senhaHash))) return "E-mail ou senha inválidos.";
  await criarSessao({ id: usuario.id, email: usuario.email, papel: usuario.papel });
  redirect("/");
}

export async function criarPrimeiraConta(_prev: string | null, fd: FormData): Promise<string | null> {
  const nome = txt(fd, "nome");
  const email = txt(fd, "email").toLowerCase();
  const senha = String(fd.get("senha") ?? "");
  const confirmar = String(fd.get("confirmarSenha") ?? "");
  if (nome.length < 2) return "Informe seu nome.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "Informe um e-mail válido.";
  if (!senha) return "Informe uma senha.";
  if (senha !== confirmar) return "As senhas não conferem.";

  const [existente] = await db.select({ id: usuarios.id }).from(usuarios).limit(1);
  if (existente) return "A configuração inicial já foi concluída. Entre com sua conta.";

  const senhaHash = await hashSenha(senha);
  let usuario;
  try {
    [usuario] = await db
      .insert(usuarios)
      .values({ nome, email, senhaHash, papel: "admin" })
      .returning({ id: usuarios.id, email: usuarios.email, papel: usuarios.papel });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "23505") {
      return "A conta inicial já foi criada. Entre com suas credenciais.";
    }
    throw error;
  }
  await criarSessao(usuario);
  redirect("/");
}

export async function sair() {
  await encerrarSessao();
  redirect("/login");
}

type ConviteState = { error?: string; url?: string };

export async function criarConvite(_prev: ConviteState, fd: FormData): Promise<ConviteState> {
  const sessao = await lerSessao();
  if (sessao?.papel !== "admin") return { error: "Somente um administrador pode criar convites." };
  const email = txt(fd, "email").toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Informe um e-mail válido." };

  const [existente] = await db.select({ id: usuarios.id }).from(usuarios).where(eq(usuarios.email, email)).limit(1);
  if (existente) return { error: "Já existe uma conta com esse e-mail." };

  const token = randomBytes(32).toString("hex");
  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host");
  const protocolo = requestHeaders.get("x-forwarded-proto") ?? "http";
  const origem = process.env.APP_URL ?? (host ? `${protocolo}://${host}` : "");
  if (!origem) return { error: "Não foi possível determinar o endereço do app. Configure APP_URL." };
  const urlOrigem = new URL(origem);

  await db.delete(convites).where(eq(convites.email, email));
  await db.insert(convites).values({
    email,
    tokenHash: hashToken(token),
    expiraEm: new Date(Date.now() + 48 * 60 * 60 * 1000),
    criadoPor: sessao.id,
  });
  revalidatePath("/usuarios");
  return { url: `${urlOrigem.origin}/convite/${token}` };
}

export async function revogarConvite(id: number) {
  const sessao = await lerSessao();
  if (sessao?.papel !== "admin") throw new Error("Somente um administrador pode revogar convites.");
  await db.delete(convites).where(eq(convites.id, id));
  revalidatePath("/usuarios");
}

export async function concluirCadastro(token: string, _prev: string | null, fd: FormData): Promise<string | null> {
  const nome = txt(fd, "nome");
  const senha = String(fd.get("senha") ?? "");
  const confirmar = String(fd.get("confirmarSenha") ?? "");
  if (nome.length < 2) return "Informe seu nome.";
  if (!senha) return "Informe uma senha.";
  if (senha !== confirmar) return "As senhas não conferem.";

  const tokenHash = hashToken(token);
  const [convite] = await db
    .select()
    .from(convites)
    .where(and(eq(convites.tokenHash, tokenHash), gt(convites.expiraEm, new Date())))
    .limit(1);
  if (!convite) return "Este convite é inválido, expirou ou já foi usado.";

  const senhaHash = await hashSenha(senha);
  const [usuario] = await db
    .insert(usuarios)
    .values({ nome, email: convite.email, senhaHash, papel: "equipe" })
    .returning({ id: usuarios.id, email: usuarios.email, papel: usuarios.papel });
  await db.delete(convites).where(eq(convites.id, convite.id));
  await criarSessao(usuario);
  redirect("/");
}

/* ---------- agendamentos ---------- */
export async function salvarAgendamento(fd: FormData) {
  const id = idDe(fd);
  const clienteNome = txt(fd, "clienteNome") || "Cliente sem nome";
  const clienteId = await garantirCliente(clienteNome === "Cliente sem nome" ? "" : clienteNome, opt(fd, "telefone"));
  const status = txt(fd, "status");
  const dados = {
    clienteId,
    clienteNome,
    veiculo: opt(fd, "veiculo"),
    placa: opt(fd, "placa")?.toUpperCase() ?? null,
    servicoNome: txt(fd, "servicoNome") || "Serviço",
    valor: dinheiro(txt(fd, "valor")),
    data: isISO(txt(fd, "data")) ? txt(fd, "data") : hojeISO(),
    hora: txt(fd, "hora") || "08:00",
    status: (STATUS_KEYS as readonly string[]).includes(status) ? status : "agendado",
    formaPagamento: opt(fd, "formaPagamento"),
    observacoes: opt(fd, "observacoes"),
  };
  let agId = id;
  if (id) await db.update(agendamentos).set(dados).where(eq(agendamentos.id, id));
  else {
    const [novo] = await db.insert(agendamentos).values(dados).returning({ id: agendamentos.id });
    agId = novo.id;
  }
  if (agId) await sincronizarGanho(agId);
  atualizar();
}

export async function mudarStatus(id: number, status: string) {
  if (!(STATUS_KEYS as readonly string[]).includes(status)) return;
  await db.update(agendamentos).set({ status }).where(eq(agendamentos.id, id));
  await sincronizarGanho(id);
  atualizar();
}

export async function excluirAgendamento(id: number) {
  await db.delete(agendamentos).where(eq(agendamentos.id, id));
  atualizar();
}

/* ---------- clientes ---------- */
export async function salvarCliente(fd: FormData) {
  const id = idDe(fd);
  const nome = txt(fd, "nome");
  if (!nome) return;
  const dados = { nome, telefone: opt(fd, "telefone"), observacoes: opt(fd, "observacoes") };
  if (id) {
    await db.update(clientes).set(dados).where(eq(clientes.id, id));
    await db.update(agendamentos).set({ clienteNome: nome }).where(eq(agendamentos.clienteId, id));
  } else {
    await db.insert(clientes).values(dados);
  }
  atualizar();
}

export async function excluirCliente(id: number) {
  await db.delete(clientes).where(eq(clientes.id, id));
  atualizar();
}

/* ---------- serviços ---------- */
export async function salvarServico(fd: FormData) {
  const id = idDe(fd);
  const nome = txt(fd, "nome");
  if (!nome) return;
  const dados = { nome, preco: dinheiro(txt(fd, "preco")), duracaoMin: Number(fd.get("duracaoMin")) || 60 };
  if (id) await db.update(servicos).set(dados).where(eq(servicos.id, id));
  else await db.insert(servicos).values(dados);
  atualizar();
}

export async function alternarServico(id: number) {
  await db.update(servicos).set({ ativo: sql`not ${servicos.ativo}` }).where(eq(servicos.id, id));
  atualizar();
}

export async function excluirServico(id: number) {
  await db.delete(servicos).where(eq(servicos.id, id));
  atualizar();
}

/* ---------- financeiro ---------- */
export async function salvarTransacao(fd: FormData) {
  const id = idDe(fd);
  const dados = {
    tipo: txt(fd, "tipo") === "ganho" ? "ganho" : "gasto",
    categoria: txt(fd, "categoria") || "Outros",
    descricao: opt(fd, "descricao"),
    valor: dinheiro(txt(fd, "valor")),
    data: isISO(txt(fd, "data")) ? txt(fd, "data") : hojeISO(),
    formaPagamento: opt(fd, "formaPagamento"),
  };
  if (id) await db.update(transacoes).set(dados).where(and(eq(transacoes.id, id), isNull(transacoes.agendamentoId)));
  else await db.insert(transacoes).values(dados);
  atualizar();
}

export async function excluirTransacao(id: number) {
  await db.delete(transacoes).where(and(eq(transacoes.id, id), isNull(transacoes.agendamentoId)));
  atualizar();
}

export async function salvarMeta(fd: FormData) {
  const valor = dinheiro(txt(fd, "meta"));
  await db
    .insert(configuracoes)
    .values({ chave: "meta_mensal", valor })
    .onConflictDoUpdate({ target: configuracoes.chave, set: { valor } });
  atualizar();
}
