"use client";

import { useState } from "react";
import type { Transacao } from "@/db/schema";
import { CATEGORIAS_GANHO, CATEGORIAS_GASTO, FORMAS } from "@/lib/utils";
import { mascaraMoeda } from "@/lib/input-masks";
import { Campo } from "./campo";
import { InputMascarado } from "./input-mascarado";

export function TransacaoCampos({ dataPadrao, tipoPadrao = "gasto", inicial }: { dataPadrao: string; tipoPadrao?: "ganho" | "gasto"; inicial?: Transacao }) {
  const [tipo, setTipo] = useState<string>(inicial?.tipo ?? tipoPadrao);
  const [valor, setValor] = useState(inicial ? mascaraMoeda(String(inicial.valor)) : "");
  const categorias = tipo === "ganho" ? CATEGORIAS_GANHO : CATEGORIAS_GASTO;
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {inicial && <input type="hidden" name="id" value={inicial.id} />}
      <Campo label="Tipo">
        <select name="tipo" value={tipo} onChange={(e) => setTipo(e.target.value)} className="input">
          <option value="gasto">Gasto (saiu dinheiro)</option>
          <option value="ganho">Ganho (entrou dinheiro)</option>
        </select>
      </Campo>
      <Campo label="Categoria">
        <select name="categoria" key={tipo} defaultValue={inicial?.tipo === tipo ? inicial.categoria : categorias[0]} className="input">
          {categorias.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </Campo>
      <Campo label="Valor (R$)">
        <InputMascarado name="valor" required inputMode="decimal" value={valor} onValueChange={setValor} mascara="moeda" className="input" placeholder="0,00" />
      </Campo>
      <Campo label="Data">
        <input name="data" type="date" required defaultValue={inicial?.data ?? dataPadrao} className="input" />
      </Campo>
      <Campo label="Descrição" className="sm:col-span-2">
        <input name="descricao" defaultValue={inicial?.descricao ?? ""} className="input" placeholder="Ex.: Compra de polidor e boinas" />
      </Campo>
      <Campo label="Forma de pagamento" className="sm:col-span-2">
        <select name="formaPagamento" defaultValue={inicial?.formaPagamento ?? ""} className="input">
          <option value="">Não informar</option>
          {FORMAS.map((f) => (
            <option key={f}>{f}</option>
          ))}
        </select>
      </Campo>
    </div>
  );
}
