"use client";

import { useId, useState } from "react";
import type { Agendamento } from "@/db/schema";
import { FORMAS, STATUS, STATUS_KEYS } from "@/lib/utils";
import { mascaraMoeda } from "@/lib/input-masks";
import { Campo } from "./campo";
import { InputMascarado } from "./input-mascarado";

type Props = {
  servicos: { nome: string; preco: number }[];
  clientes: { nome: string; telefone: string | null }[];
  dataPadrao: string;
  inicial?: Agendamento;
};

export function AgendamentoCampos({ servicos, clientes, dataPadrao, inicial }: Props) {
  const uid = useId();
  const [cliente, setCliente] = useState(inicial?.clienteNome ?? "");
  const [telefone, setTelefone] = useState(clientes.find((c) => c.nome === inicial?.clienteNome)?.telefone ?? "");
  const [servico, setServico] = useState(inicial?.servicoNome ?? "");
  const [valor, setValor] = useState(inicial ? mascaraMoeda(String(inicial.valor)) : "");

  const aoCliente = (v: string) => {
    setCliente(v);
    const c = clientes.find((x) => x.nome.toLowerCase() === v.toLowerCase());
    if (c?.telefone) setTelefone(c.telefone);
  };
  const aoServico = (v: string) => {
    setServico(v);
    const s = servicos.find((x) => x.nome.toLowerCase() === v.toLowerCase());
    if (s) setValor(s.preco.toFixed(2).replace(".", ","));
  };

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {inicial && <input type="hidden" name="id" value={inicial.id} />}
      <Campo label="Cliente">
        <input name="clienteNome" required list={`${uid}-clientes`} value={cliente} onChange={(e) => aoCliente(e.target.value)} className="input" placeholder="Nome do cliente" autoComplete="off" />
        <datalist id={`${uid}-clientes`}>
          {clientes.map((c) => (
            <option key={c.nome} value={c.nome} />
          ))}
        </datalist>
      </Campo>
      <Campo label="Telefone">
        <InputMascarado name="telefone" value={telefone} onValueChange={setTelefone} mascara="telefone" className="input" inputMode="tel" autoComplete="tel" placeholder="(12) 90000-0000" />
      </Campo>
      <Campo label="Carro">
        <input name="veiculo" defaultValue={inicial?.veiculo ?? ""} className="input" placeholder="Ex.: Civic preto" />
      </Campo>
      <Campo label="Placa">
        <InputMascarado name="placa" defaultValue={inicial?.placa ?? ""} mascara="placa" className="input uppercase tracking-wider" maxLength={12} placeholder="ABC1D23" />
      </Campo>
      <Campo label="Serviço">
        <input name="servicoNome" required list={`${uid}-servicos`} value={servico} onChange={(e) => aoServico(e.target.value)} className="input" placeholder="Escolha ou digite" autoComplete="off" />
        <datalist id={`${uid}-servicos`}>
          {servicos.map((s) => (
            <option key={s.nome} value={s.nome} />
          ))}
        </datalist>
      </Campo>
      <Campo label="Valor combinado (R$)">
        <InputMascarado name="valor" required inputMode="decimal" value={valor} onValueChange={setValor} mascara="moeda" className="input" placeholder="0,00" />
      </Campo>
      <Campo label="Data">
        <input name="data" type="date" required defaultValue={inicial?.data ?? dataPadrao} className="input" />
      </Campo>
      <Campo label="Horário">
        <input name="hora" type="time" required defaultValue={inicial?.hora ?? "08:00"} className="input" />
      </Campo>
      <Campo label="Status">
        <select name="status" defaultValue={inicial?.status ?? "agendado"} className="input">
          {STATUS_KEYS.map((s) => (
            <option key={s} value={s}>
              {STATUS[s].label}
            </option>
          ))}
        </select>
      </Campo>
      <Campo label="Forma de pagamento">
        <select name="formaPagamento" defaultValue={inicial?.formaPagamento ?? ""} className="input">
          <option value="">A definir</option>
          {FORMAS.map((f) => (
            <option key={f}>{f}</option>
          ))}
        </select>
      </Campo>
      <Campo label="Observações" className="sm:col-span-2">
        <textarea name="observacoes" defaultValue={inicial?.observacoes ?? ""} rows={2} className="input" placeholder="Detalhes do serviço, riscos, pedidos do cliente..." />
      </Campo>
    </div>
  );
}
