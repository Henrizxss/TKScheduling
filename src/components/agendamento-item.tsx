import type { Agendamento } from "@/db/schema";
import { dataBR } from "@/lib/dates";
import { STATUS, brl, cn, num, type StatusKey } from "@/lib/utils";
import { StatusSelect } from "./ui";

export function AgendamentoItem({ ag, acoes, mostrarData }: { ag: Agendamento; acoes?: React.ReactNode; mostrarData?: boolean }) {
  const cancelado = ag.status === "cancelado";
  const st = STATUS[ag.status as StatusKey] ?? STATUS.agendado;
  return (
    <div className={cn("flex flex-col gap-3 p-4 sm:flex-row sm:items-center", cancelado && "opacity-60")}>
      <div className="w-16 shrink-0">
        {mostrarData && <p className="muted text-xs">{dataBR(ag.data).slice(0, 5)}</p>}
        <p className="font-display text-2xl font-semibold tabular-nums leading-none">{ag.hora}</p>
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{ag.clienteNome}</p>
        <p className="muted flex flex-wrap items-center gap-x-2 text-sm">
          <span>{ag.veiculo || "Veículo não informado"}</span>
          {ag.placa && <span className="rounded bg-ink/5 px-1.5 text-xs font-semibold tracking-wider dark:bg-white/10">{ag.placa}</span>}
        </p>
        <p className="mt-0.5 text-sm">{ag.servicoNome}</p>
        {ag.observacoes && <p className="muted mt-0.5 text-xs italic">{ag.observacoes}</p>}
      </div>
      <div className="flex flex-col gap-2 sm:items-end">
        <div className="flex items-center gap-2">
          <span className="font-display text-lg font-semibold tabular-nums">{brl(num(ag.valor))}</span>
          <span className={cn("chip sm:hidden", st.cls)}>{st.label}</span>
          {acoes}
        </div>
        <StatusSelect id={ag.id} status={ag.status} />
      </div>
    </div>
  );
}
