"use client";

import { AlertTriangle, FileSpreadsheet, RotateCcw, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { dataBR } from "@/lib/dates";
import { brl, cn } from "@/lib/utils";

type LinhaPrevia = {
  data: string;
  descricao: string;
  valor: number;
  slot: 1 | 2;
  aba: string;
  linha: number;
};

type RespostaPrevia = {
  linhas: LinhaPrevia[];
  ignoradas: number;
  avisos: string[];
};

type ResumoLote = {
  status: "em_andamento" | "concluido" | "desfeito";
  criadoEm: string;
  importados: number;
  duplicados: number;
  desfeitoEm: string | null;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object";
}

function lerResumoLote(value: unknown): ResumoLote | null {
  if (!isRecord(value)) return null;
  if (
    (value.status !== "em_andamento" && value.status !== "concluido" && value.status !== "desfeito") ||
    typeof value.criadoEm !== "string" ||
    typeof value.importados !== "number" ||
    typeof value.duplicados !== "number"
  ) {
    return null;
  }
  return {
    status: value.status,
    criadoEm: value.criadoEm,
    importados: value.importados,
    duplicados: value.duplicados,
    desfeitoEm: typeof value.desfeitoEm === "string" ? value.desfeitoEm : null,
  };
}

function lerLinhasPrevia(value: unknown): LinhaPrevia[] | null {
  if (!Array.isArray(value) || value.length === 0) return null;
  const linhas: LinhaPrevia[] = [];
  for (const item of value) {
    if (!isRecord(item)) return null;
    if (
      typeof item.data !== "string" ||
      typeof item.descricao !== "string" ||
      typeof item.valor !== "number" ||
      (item.slot !== 1 && item.slot !== 2) ||
      typeof item.aba !== "string" ||
      typeof item.linha !== "number"
    ) {
      return null;
    }
    linhas.push({
      data: item.data,
      descricao: item.descricao,
      valor: item.valor,
      slot: item.slot,
      aba: item.aba,
      linha: item.linha,
    });
  }
  return linhas;
}

async function jsonResposta(response: Response): Promise<Record<string, unknown>> {
  try {
    const body: unknown = await response.json();
    return isRecord(body) ? body : {};
  } catch {
    return {};
  }
}

export function ImportarAgendamentos() {
  const router = useRouter();
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [previa, setPrevia] = useState<RespostaPrevia | null>(null);
  const [ultimoLote, setUltimoLote] = useState<ResumoLote | null>(null);
  const [descricaoComo, setDescricaoComo] = useState<"cliente" | "servico">("cliente");
  const [clientePadrao, setClientePadrao] = useState("Cliente sem nome");
  const [servicoPadrao, setServicoPadrao] = useState("Importado do Excel");
  const [hora1, setHora1] = useState("08:00");
  const [hora2, setHora2] = useState("09:00");
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");
  const [ocupado, setOcupado] = useState(false);

  const carregarUltimoLote = useCallback(async () => {
    const response = await fetch("/api/import/agendamentos?modo=ultimo", { cache: "no-store" });
    const result = await jsonResposta(response);
    if (!response.ok) throw new Error(typeof result.error === "string" ? result.error : "Não foi possível consultar o último lote.");
    setUltimoLote(lerResumoLote(result.ultimo));
  }, []);

  useEffect(() => {
    carregarUltimoLote().catch((error: unknown) => {
      setErro(error instanceof Error ? error.message : "Não foi possível consultar o último lote.");
    });
  }, [carregarUltimoLote]);

  const selecionarArquivo = (file: File | null) => {
    setArquivo(file);
    setPrevia(null);
    setErro("");
    setSucesso("");
  };

  const analisar = async () => {
    if (!arquivo) {
      setErro("Selecione uma planilha .xlsx.");
      return;
    }
    if (!arquivo.name.toLowerCase().endsWith(".xlsx")) {
      setErro("O formato aceito nesta versão beta é .xlsx.");
      return;
    }
    if (arquivo.size > 4 * 1024 * 1024) {
      setErro("O arquivo ultrapassa o limite beta de 4 MB.");
      return;
    }

    setOcupado(true);
    setErro("");
    setSucesso("");
    setPrevia(null);
    try {
      const formData = new FormData();
      formData.append("arquivo", arquivo);
      const response = await fetch("/api/import/agendamentos?modo=previa", { method: "POST", body: formData });
      const result = await jsonResposta(response);
      if (!response.ok) throw new Error(typeof result.error === "string" ? result.error : "Não foi possível analisar a planilha.");
      const linhas = lerLinhasPrevia(result.linhas);
      if (!linhas) throw new Error("A resposta da prévia está inválida. Tente novamente.");
      setPrevia({
        linhas,
        ignoradas: typeof result.ignoradas === "number" ? result.ignoradas : 0,
        avisos: Array.isArray(result.avisos) ? result.avisos.filter((item): item is string => typeof item === "string") : [],
      });
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível analisar a planilha.");
    } finally {
      setOcupado(false);
    }
  };

  const importar = async () => {
    if (!previa || !previa.linhas.length || !clientePadrao.trim() || !servicoPadrao.trim()) {
      setErro("Confira as configurações antes de importar.");
      return;
    }

    setOcupado(true);
    setErro("");
    setSucesso("");
    try {
      const response = await fetch("/api/import/agendamentos?modo=importar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          linhas: previa.linhas,
          configuracao: { descricaoComo, clientePadrao, servicoPadrao, hora1, hora2 },
        }),
      });
      const result = await jsonResposta(response);
      if (!response.ok) throw new Error(typeof result.error === "string" ? result.error : "Não foi possível importar os agendamentos.");
      const importados = typeof result.importados === "number" ? result.importados : 0;
      const duplicados = typeof result.duplicados === "number" ? result.duplicados : 0;
      setSucesso(`${importados} agendamentos importados.${duplicados ? ` ${duplicados} duplicados foram ignorados.` : ""}`);
      setUltimoLote(lerResumoLote(result.ultimo));
      if (importados > 0) router.refresh();
      else await carregarUltimoLote();
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível importar os agendamentos.");
      try {
        await carregarUltimoLote();
      } catch {
        setErro((atual) => `${atual} Não foi possível atualizar o estado do último lote.`);
      }
    } finally {
      setOcupado(false);
    }
  };

  const desfazer = async () => {
    const confirmado = window.confirm(
      "Desfazer o último lote? Os agendamentos importados e os ganhos associados serão removidos. Clientes criados exclusivamente por esse lote também serão removidos; clientes usados por outros agendamentos serão mantidos.",
    );
    if (!confirmado) return;

    setOcupado(true);
    setErro("");
    setSucesso("");
    try {
      const response = await fetch("/api/import/agendamentos?modo=desfazer", { method: "POST" });
      const result = await jsonResposta(response);
      if (!response.ok) throw new Error(typeof result.error === "string" ? result.error : "Não foi possível desfazer o último lote.");
      const removidos = typeof result.removidos === "number" ? result.removidos : 0;
      const clientesRemovidos = typeof result.clientesRemovidos === "number" ? result.clientesRemovidos : 0;
      setUltimoLote(lerResumoLote(result.ultimo));
      setSucesso(`Lote desfeito: ${removidos} agendamentos e ${clientesRemovidos} clientes exclusivos removidos.`);
      router.refresh();
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível desfazer o último lote.");
      try {
        await carregarUltimoLote();
      } catch {
        setErro((atual) => `${atual} Não foi possível atualizar o estado do último lote.`);
      }
    } finally {
      setOcupado(false);
    }
  };

  const ultimoDisponivel = ultimoLote?.status === "concluido" || ultimoLote?.status === "em_andamento";

  return (
    <div className="space-y-6">
      <section className="card p-4 sm:p-6">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-amber-100 p-2.5 text-amber-900 dark:bg-amber-400/15 dark:text-amber-300">
            <AlertTriangle size={20} />
          </div>
          <div>
            <h2 className="font-display text-lg font-semibold">Importação beta</h2>
            <p className="muted mt-1 text-sm">
              Compatível com o modelo mostrado: DATA, AGENDAMENTO 1, VALOR, AGENDAMENTO 2 e VALOR. Totais do dia e da semana são ignorados.
              A importação cria agendamentos e, para datas anteriores a hoje, também registra os ganhos no financeiro.
            </p>
          </div>
          <span className="chip ml-auto shrink-0 bg-amber-100 text-amber-900 dark:bg-amber-400/15 dark:text-amber-300">Beta</span>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
          <div>
            <label htmlFor="planilha-agendamentos" className="label">Arquivo Excel (.xlsx, até 4 MB)</label>
            <input
              id="planilha-agendamentos"
              type="file"
              accept=".xlsx"
              className="input file:mr-3 file:rounded-md file:border-0 file:bg-ink/5 file:px-3 file:py-1.5 file:text-sm dark:file:bg-white/10"
              onChange={(event) => selecionarArquivo(event.target.files?.[0] ?? null)}
            />
          </div>
          <button type="button" onClick={analisar} disabled={!arquivo || ocupado} className="btn btn-primary">
            <Upload size={16} /> {ocupado ? "Analisando..." : "Analisar planilha"}
          </button>
        </div>

        {arquivo && (
          <p className="muted mt-2 flex items-center gap-2 text-sm">
            <FileSpreadsheet size={16} className="shrink-0 text-emerald-600" />
            <span className="truncate">{arquivo.name}</span>
            <span className="shrink-0">{(arquivo.size / 1024).toFixed(0)} KB</span>
          </p>
        )}

        {previa && (
          <div className="mt-5 space-y-4">
            <div className="rounded-xl border border-ink/10 p-3 dark:border-white/10">
              <p className="font-semibold">{previa.linhas.length} agendamentos encontrados</p>
              <p className="muted text-xs">Prévia dos primeiros {Math.min(8, previa.linhas.length)}. Confira antes de confirmar a importação.</p>
              <ul className="mt-2 max-h-56 divide-y divide-ink/10 overflow-y-auto dark:divide-white/10">
                {previa.linhas.slice(0, 8).map((linha, index) => (
                  <li key={`${linha.aba}-${linha.linha}-${linha.slot}-${index}`} className="flex items-center justify-between gap-3 py-2 text-sm">
                    <span className="min-w-0">
                      <span className="block font-medium">{dataBR(linha.data)} · Agendamento {linha.slot}</span>
                      <span className="muted block truncate">{linha.descricao || "Sem descrição"}</span>
                    </span>
                    <span className="shrink-0 font-semibold tabular-nums">{brl(linha.valor)}</span>
                  </li>
                ))}
              </ul>
            </div>

            {(previa.ignoradas > 0 || previa.avisos.length > 0) && (
              <div className="rounded-xl bg-amber-50 p-3 text-xs text-amber-950 dark:bg-amber-400/10 dark:text-amber-100">
                {previa.ignoradas > 0 && <p>{previa.ignoradas} linhas/agendamentos inválidos serão ignorados.</p>}
                {previa.avisos.slice(0, 4).map((aviso) => <p key={aviso} className="mt-1">{aviso}</p>)}
                {previa.avisos.length > 4 && <p className="mt-1">Há outros avisos; confira a planilha original antes de importar.</p>}
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-medium">
                Texto das colunas Agendamento representa
                <select
                  value={descricaoComo}
                  onChange={(event) => setDescricaoComo(event.target.value === "servico" ? "servico" : "cliente")}
                  className="input mt-1"
                >
                  <option value="cliente">Nome do cliente</option>
                  <option value="servico">Nome do serviço</option>
                </select>
              </label>
              <label className="text-sm font-medium">
                Nome padrão do cliente
                <input value={clientePadrao} onChange={(event) => setClientePadrao(event.target.value)} maxLength={100} className="input mt-1" />
              </label>
              <label className="text-sm font-medium">
                Serviço padrão
                <input value={servicoPadrao} onChange={(event) => setServicoPadrao(event.target.value)} maxLength={100} className="input mt-1" />
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label className="text-sm font-medium">
                  Horário agendamento 1
                  <input type="time" value={hora1} onChange={(event) => setHora1(event.target.value)} className="input mt-1" />
                </label>
                <label className="text-sm font-medium">
                  Horário agendamento 2
                  <input type="time" value={hora2} onChange={(event) => setHora2(event.target.value)} className="input mt-1" />
                </label>
              </div>
            </div>
            <p className="muted text-xs">
              A planilha não contém horário nem todos os dados de cliente/serviço. Os horários e nomes padrão acima serão usados quando faltarem informações.
              Datas de hoje ou futuras ficam agendadas; datas anteriores a hoje ficam concluídas e entram no financeiro.
            </p>
            <button type="button" onClick={importar} disabled={ocupado} className={cn("btn btn-primary w-full", ocupado && "cursor-wait")}>
              {ocupado ? "Importando..." : `Confirmar e importar ${previa.linhas.length} agendamentos`}
            </button>
          </div>
        )}
      </section>

      <section className="card p-4 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold">Último lote importado</h2>
            {!ultimoLote ? (
              <p className="muted mt-1 text-sm">Ainda não há importações nesta conta.</p>
            ) : (
              <>
                <p className="muted mt-1 text-sm">
                  {ultimoLote.status === "desfeito" ? "Lote desfeito" : `${ultimoLote.importados} agendamentos · ${ultimoLote.duplicados} duplicados ignorados`}
                </p>
                <p className="muted text-xs">
                  {ultimoLote.status === "desfeito" && ultimoLote.desfeitoEm
                    ? `Desfeito em ${new Date(ultimoLote.desfeitoEm).toLocaleString("pt-BR")}`
                    : `Importado em ${new Date(ultimoLote.criadoEm).toLocaleString("pt-BR")}`}
                </p>
              </>
            )}
          </div>
          {ultimoDisponivel && (
            <button type="button" onClick={desfazer} disabled={ocupado} className="btn btn-ghost text-red-700 dark:text-red-300">
              <RotateCcw size={16} /> {ocupado ? "Processando..." : "Desfazer último import"}
            </button>
          )}
        </div>
        {ultimoLote?.status === "em_andamento" && (
          <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-950 dark:bg-amber-400/10 dark:text-amber-100">
            O lote anterior não terminou corretamente. Use o botão para remover o que foi gravado e tente novamente.
          </p>
        )}
      </section>

      {erro && <p role="alert" className="text-sm font-medium text-red-600">{erro}</p>}
      {sucesso && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm font-medium text-emerald-800 dark:bg-emerald-400/10 dark:text-emerald-300">{sucesso}</p>}
    </div>
  );
}
