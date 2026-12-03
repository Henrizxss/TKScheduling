"use client";

import { Pencil } from "lucide-react";
import { salvarMeta } from "@/app/actions";
import { brl } from "@/lib/utils";
import { Campo } from "./campo";
import { InputMascarado } from "./input-mascarado";
import { BarraProgresso, FormModal } from "./ui";

export function MetaCard({ meta, atual }: { meta: number; atual: number }) {
  const pct = meta > 0 ? (atual / meta) * 100 : 0;
  return (
    <div className="card p-5">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="font-display text-lg font-semibold">Meta do mês</h2>
          <p className="muted text-sm">Faturamento até agora</p>
        </div>
        <FormModal trigger={<Pencil size={16} />} triggerClass="btn-icon" triggerLabel="Definir meta" title="Meta de faturamento do mês" action={salvarMeta}>
          <Campo label="Quanto quer faturar por mês? (R$)">
            <InputMascarado name="meta" inputMode="decimal" required defaultValue={meta ? String(meta.toFixed(2)) : ""} mascara="moeda" className="input" placeholder="10000,00" />
          </Campo>
        </FormModal>
      </div>
      {meta > 0 ? (
        <>
          <p className="mt-4 font-display text-3xl font-semibold tabular-nums">{Math.round(pct)}%</p>
          <div className="mt-2">
            <BarraProgresso pct={pct} />
          </div>
          <p className="muted mt-2 text-sm">
            {brl(atual)} de {brl(meta)}
            {atual < meta && <> — faltam {brl(meta - atual)}</>}
          </p>
        </>
      ) : (
        <p className="muted mt-4 text-sm">Defina uma meta para acompanhar o progresso do mês.</p>
      )}
    </div>
  );
}
