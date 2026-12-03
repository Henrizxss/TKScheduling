import { clsx, type ClassValue } from "clsx";

export const cn = (...inputs: ClassValue[]) => clsx(inputs);
export const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const num = (v: unknown) => Number(v ?? 0) || 0;

export const STATUS_KEYS = ["agendado", "em_andamento", "concluido", "cancelado"] as const;
export type StatusKey = (typeof STATUS_KEYS)[number];

export const STATUS: Record<StatusKey, { label: string; cls: string }> = {
  agendado: { label: "Agendado", cls: "bg-sky-100 text-sky-800 dark:bg-sky-400/15 dark:text-sky-300" },
  em_andamento: { label: "Em andamento", cls: "bg-amber-100 text-amber-900 dark:bg-amber-400/15 dark:text-amber-300" },
  concluido: { label: "Concluído", cls: "bg-emerald-100 text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-300" },
  cancelado: { label: "Cancelado", cls: "bg-slate-200 text-slate-700 dark:bg-white/10 dark:text-slate-300" },
};

export const FORMAS = ["Pix", "Dinheiro", "Cartão de débito", "Cartão de crédito"];
export const CATEGORIAS_GASTO = ["Produtos", "Aluguel", "Água e luz", "Funcionário", "Equipamentos", "Marketing", "Outros"];
export const CATEGORIAS_GANHO = ["Serviço", "Outros ganhos"];
