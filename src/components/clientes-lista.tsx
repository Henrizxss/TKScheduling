"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Pencil, Phone, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { excluirCliente, salvarCliente } from "@/app/actions";
import { dataBR } from "@/lib/dates";
import { STATUS, brl, cn, type StatusKey } from "@/lib/utils";
import { Campo } from "./campo";
import { DeleteButton, FormModal } from "./ui";
import { InputMascarado } from "./input-mascarado";

export type ClienteItem = {
  id: number;
  nome: string;
  telefone: string | null;
  observacoes: string | null;
  visitas: number;
  total: number;
  ultima: string | null;
  diasSem: number | null;
  carros: string[];
  historico: { id: number; data: string; servico: string; valor: number; status: string; veiculo: string | null }[];
};

export function ClienteCampos({ c }: { c?: Pick<ClienteItem, "id" | "nome" | "telefone" | "observacoes"> }) {
  return (
    <div className="space-y-3">
      {c && <input type="hidden" name="id" value={c.id} />}
      <Campo label="Nome">
        <input name="nome" required defaultValue={c?.nome ?? ""} className="input" />
      </Campo>
      <Campo label="Telefone">
        <InputMascarado name="telefone" defaultValue={c?.telefone ?? ""} mascara="telefone" inputMode="tel" autoComplete="tel" className="input" placeholder="(12) 90000-0000" />
      </Campo>
      <Campo label="Observações">
        <textarea name="observacoes" defaultValue={c?.observacoes ?? ""} rows={3} className="input" placeholder="Preferências, cuidados com o carro..." />
      </Campo>
    </div>
  );
}

export function ClientesLista({ itens }: { itens: ClienteItem[] }) {
  const [q, setQ] = useState("");
  const [aberto, setAberto] = useState<number | null>(null);
  const lista = useMemo(() => {
    const t = q.trim().toLowerCase();
    return itens.filter((i) => !t || `${i.nome} ${i.telefone ?? ""} ${i.carros.join(" ")}`.toLowerCase().includes(t));
  }, [itens, q]);

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search size={16} className="muted absolute left-3 top-1/2 -translate-y-1/2" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por nome, telefone ou carro" className="input pl-9" aria-label="Buscar clientes" />
      </div>

      {lista.length === 0 ? (
        <div className="card p-10 text-center">
          <p className="font-medium">{itens.length ? "Nenhum cliente encontrado." : "Nenhum cliente ainda."}</p>
          <p className="muted mt-1 text-sm">Os clientes entram aqui automaticamente quando você cria um agendamento.</p>
        </div>
      ) : (
        <ul className="card divide-y divide-ink/10 dark:divide-white/10">
          {lista.map((c) => {
            const open = aberto === c.id;
            return (
              <li key={c.id}>
                <div className="flex items-center gap-2 p-3 sm:p-4">
                  <button type="button" aria-expanded={open} onClick={() => setAberto(open ? null : c.id)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ink font-display font-semibold text-wax dark:bg-white/10">
                      {c.nome.slice(0, 1).toUpperCase()}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{c.nome}</span>
                      <span className="muted block truncate text-sm">
                        {c.visitas} {c.visitas === 1 ? "serviço" : "serviços"} - {brl(c.total)} no total
                      </span>
                    </span>
                    {c.diasSem !== null && c.diasSem > 45 && (
                      <span className="chip hidden bg-amber-100 text-amber-900 sm:inline-flex dark:bg-amber-400/15 dark:text-amber-300">Sem voltar há {c.diasSem} dias</span>
                    )}
                    <ChevronDown size={18} className={cn("muted shrink-0 transition-transform", open && "rotate-180")} />
                  </button>
                  {c.telefone && (
                    <a href={`tel:${c.telefone.replace(/\D/g, "")}`} aria-label={`Ligar para ${c.nome}`} className="btn-icon">
                      <Phone size={16} />
                    </a>
                  )}
                  <FormModal trigger={<Pencil size={16} />} triggerClass="btn-icon" triggerLabel="Editar cliente" title="Editar cliente" action={salvarCliente}>
                    <ClienteCampos c={c} />
                  </FormModal>
                  <DeleteButton action={excluirCliente} id={c.id} texto={`Excluir ${c.nome}? O histórico de agendamentos continua salvo.`} />
                </div>
                <AnimatePresence initial={false}>
                  {open && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                      <div className="space-y-3 px-4 pb-4 text-sm">
                        {c.telefone && <p className="muted">Telefone: {c.telefone}</p>}
                        {c.observacoes && <p className="italic">{c.observacoes}</p>}
                        {c.carros.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {c.carros.map((v) => (
                              <span key={v} className="chip bg-ink/5 dark:bg-white/10">{v}</span>
                            ))}
                          </div>
                        )}
                        {c.historico.length === 0 ? (
                          <p className="muted">Sem serviços registrados.</p>
                        ) : (
                          <ul className="space-y-1.5">
                            {c.historico.map((h) => {
                              const st = STATUS[h.status as StatusKey] ?? STATUS.agendado;
                              return (
                                <li key={h.id} className="flex items-center justify-between gap-2">
                                  <span className="min-w-0 truncate">
                                    <span className="muted tabular-nums">{dataBR(h.data)}</span> {h.servico}
                                  </span>
                                  <span className="flex shrink-0 items-center gap-2">
                                    <span className={cn("chip", st.cls)}>{st.label}</span>
                                    <span className="w-24 text-right font-medium tabular-nums">{brl(h.valor)}</span>
                                  </span>
                                </li>
                              );
                            })}
                          </ul>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
