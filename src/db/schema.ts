import { boolean, date, integer, numeric, pgTable, serial, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const clientes = pgTable("clientes", {
  id: serial("id").primaryKey(),
  nome: text("nome").notNull(),
  telefone: text("telefone"),
  observacoes: text("observacoes"),
  criadoEm: timestamp("criado_em").defaultNow().notNull(),
});

export const servicos = pgTable("servicos", {
  id: serial("id").primaryKey(),
  nome: text("nome").notNull(),
  preco: numeric("preco", { precision: 10, scale: 2 }).notNull(),
  duracaoMin: integer("duracao_min").default(60).notNull(),
  ativo: boolean("ativo").default(true).notNull(),
});

export const agendamentos = pgTable("agendamentos", {
  id: serial("id").primaryKey(),
  clienteId: integer("cliente_id").references(() => clientes.id, { onDelete: "set null" }),
  clienteNome: text("cliente_nome").notNull(),
  veiculo: text("veiculo"),
  placa: text("placa"),
  servicoNome: text("servico_nome").notNull(),
  valor: numeric("valor", { precision: 10, scale: 2 }).notNull(),
  data: date("data").notNull(),
  hora: text("hora").notNull(),
  status: text("status").default("agendado").notNull(),
  formaPagamento: text("forma_pagamento"),
  observacoes: text("observacoes"),
  criadoEm: timestamp("criado_em").defaultNow().notNull(),
});

export const transacoes = pgTable("transacoes", {
  id: serial("id").primaryKey(),
  tipo: text("tipo").notNull(), // "ganho" | "gasto"
  categoria: text("categoria").notNull(),
  descricao: text("descricao"),
  valor: numeric("valor", { precision: 10, scale: 2 }).notNull(),
  data: date("data").notNull(),
  formaPagamento: text("forma_pagamento"),
  agendamentoId: integer("agendamento_id").references(() => agendamentos.id, { onDelete: "cascade" }),
  criadoEm: timestamp("criado_em").defaultNow().notNull(),
});

export const configuracoes = pgTable("configuracoes", {
  chave: text("chave").primaryKey(),
  valor: text("valor").notNull(),
});

export const usuarios = pgTable("usuarios", {
  id: serial("id").primaryKey(),
  nome: text("nome").notNull(),
  email: text("email").notNull().unique(),
  senhaHash: text("senha_hash").notNull(),
  papel: text("papel").$type<"admin" | "equipe">().default("equipe").notNull(),
  criadoEm: timestamp("criado_em").defaultNow().notNull(),
}, (table) => [uniqueIndex("usuarios_unico_admin").on(table.papel).where(sql`${table.papel} = 'admin'`)]);

export const convites = pgTable("convites", {
  id: serial("id").primaryKey(),
  email: text("email").notNull(),
  tokenHash: text("token_hash").notNull().unique(),
  expiraEm: timestamp("expira_em").notNull(),
  criadoPor: integer("criado_por").references(() => usuarios.id, { onDelete: "cascade" }).notNull(),
  criadoEm: timestamp("criado_em").defaultNow().notNull(),
});

export type Cliente = typeof clientes.$inferSelect;
export type Servico = typeof servicos.$inferSelect;
export type Agendamento = typeof agendamentos.$inferSelect;
export type Transacao = typeof transacoes.$inferSelect;
export type Usuario = typeof usuarios.$inferSelect;
