import ExcelJS from "exceljs";

export type LinhaExcelAgendamento = {
  data: string;
  descricao: string;
  valor: number;
  slot: 1 | 2;
  aba: string;
  linha: number;
};

export type ResultadoLeituraExcel = {
  linhas: LinhaExcelAgendamento[];
  ignoradas: number;
  avisos: string[];
};

const MAX_AGENDAMENTOS = 500;
const MAX_LINHAS_PLANILHA = 5000;

function textoCelula(cell: ExcelJS.Cell) {
  return cell.text.trim();
}

function valorCelula(cell: ExcelJS.Cell): unknown {
  const value: unknown = cell.value;
  if (value && typeof value === "object" && "result" in value) {
    return value.result;
  }
  return value;
}

function cabecalho(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toUpperCase();
}

function dataISO(value: unknown): string | null {
  if (value instanceof Date && Number.isFinite(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }

  if (typeof value === "number" && value >= 20000 && value <= 80000) {
    const date = new Date(Date.UTC(1899, 11, 30) + Math.round(value * 86400000));
    return date.toISOString().slice(0, 10);
  }

  if (typeof value !== "string") return null;
  const text = value.trim();
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(text);
  const br = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(text);
  const parts = iso
    ? [Number(iso[1]), Number(iso[2]), Number(iso[3])]
    : br
      ? [Number(br[3]), Number(br[2]), Number(br[1])]
      : null;
  if (!parts) return null;

  const [year, month, day] = parts;
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function valorNumerico(value: unknown, display: string): number | null {
  if (typeof value === "number") return Number.isFinite(value) && value >= 0 ? value : null;
  if (typeof value !== "string" && !display) return null;

  const source = (typeof value === "string" ? value : display).trim();
  if (!source) return null;
  let normalized = source.replace(/[^\d,.-]/g, "");
  if (normalized.includes(",") && normalized.includes(".")) {
    if (normalized.lastIndexOf(",") > normalized.lastIndexOf(".")) {
      normalized = normalized.replace(/\./g, "").replace(",", ".");
    } else {
      normalized = normalized.replace(/,/g, "");
    }
  } else if (normalized.includes(",")) {
    normalized = normalized.replace(/\./g, "").replace(",", ".");
  } else if (/\.\d{3}$/.test(normalized)) {
    normalized = normalized.replace(/\./g, "");
  } else if ((normalized.match(/\./g) ?? []).length > 1) {
    normalized = normalized.replace(/\./g, "");
  }
  const amount = Number(normalized);
  return Number.isFinite(amount) && amount >= 0 ? amount : null;
}

function localizarCabecalho(sheet: ExcelJS.Worksheet) {
  for (let rowNumber = 1; rowNumber <= Math.min(sheet.rowCount, 30); rowNumber++) {
    const row = sheet.getRow(rowNumber);
    const lastColumn = row.cellCount;
    const labels = Array.from({ length: lastColumn }, (_, index) => cabecalho(textoCelula(row.getCell(index + 1))));
    const dataColumn = labels.findIndex((label) => label === "DATA") + 1;
    const appointmentColumns = [1, 2]
      .map((slot) => ({ slot: slot as 1 | 2, column: labels.findIndex((label) => label === `AGENDAMENTO ${slot}`) + 1 }))
      .filter((entry) => entry.column > 0);

    if (!dataColumn || !appointmentColumns.length) continue;

    const slots = appointmentColumns
      .map(({ slot, column }) => {
        const nextAppointment = appointmentColumns.find((entry) => entry.column > column)?.column ?? lastColumn + 1;
        const valueColumn = labels.findIndex((label, index) => index + 1 > column && index + 1 < nextAppointment && label === "VALOR") + 1;
        return valueColumn ? { slot, descriptionColumn: column, valueColumn } : null;
      })
      .filter((entry): entry is { slot: 1 | 2; descriptionColumn: number; valueColumn: number } => entry !== null);

    if (slots.length) return { headerRow: rowNumber, dataColumn, slots };
  }
  return null;
}

export async function lerPlanilhaAgendamentos(buffer: ArrayBuffer): Promise<ResultadoLeituraExcel> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer);

  const linhas: LinhaExcelAgendamento[] = [];
  const avisos: string[] = [];
  let ignoradas = 0;
  let encontrouModelo = false;

  for (const sheet of workbook.worksheets) {
    if (sheet.state !== "visible") continue;
    if (sheet.rowCount > MAX_LINHAS_PLANILHA) {
      throw new Error(`A aba "${sheet.name}" tem linhas demais para a importação beta.`);
    }

    const layout = localizarCabecalho(sheet);
    if (!layout) continue;
    encontrouModelo = true;

    for (let rowNumber = layout.headerRow + 1; rowNumber <= sheet.rowCount; rowNumber++) {
      const row = sheet.getRow(rowNumber);
      const date = dataISO(valorCelula(row.getCell(layout.dataColumn)));
      const slotsData = layout.slots.map(({ slot, descriptionColumn, valueColumn }) => {
        const descriptionCell = row.getCell(descriptionColumn);
        const amountCell = row.getCell(valueColumn);
        const description = textoCelula(descriptionCell);
        const rawAmount = valorCelula(amountCell);
        const hasAmount = rawAmount !== null && rawAmount !== undefined && String(rawAmount).trim() !== "";
        return {
          slot,
          description,
          hasData: Boolean(description) || hasAmount,
          amount: valorNumerico(rawAmount, textoCelula(amountCell)),
          hasAmount,
        };
      });

      if (!slotsData.some((slot) => slot.hasData)) continue;
      if (!date) {
        ignoradas++;
        if (avisos.length < 20) avisos.push(`Aba "${sheet.name}", linha ${rowNumber}: data inválida; agendamento ignorado.`);
        continue;
      }

      for (const slot of slotsData) {
        if (!slot.hasData) continue;
        if (slot.hasAmount && (slot.amount === null || slot.amount > 99999999.99)) {
          ignoradas++;
          if (avisos.length < 20) avisos.push(`Aba "${sheet.name}", linha ${rowNumber}: valor inválido no agendamento ${slot.slot}; ignorado.`);
          continue;
        }
        if (!slot.hasAmount && slot.description && avisos.length < 20) {
          avisos.push(`Aba "${sheet.name}", linha ${rowNumber}: agendamento ${slot.slot} sem valor; será importado como R$ 0,00.`);
        }

        linhas.push({
          data: date,
          descricao: slot.description.slice(0, 160),
          valor: slot.amount ?? 0,
          slot: slot.slot,
          aba: sheet.name,
          linha: rowNumber,
        });
        if (linhas.length > MAX_AGENDAMENTOS) {
          throw new Error(`A planilha excede o limite beta de ${MAX_AGENDAMENTOS} agendamentos por importação.`);
        }
      }
    }
  }

  if (!encontrouModelo) {
    throw new Error("Não encontrei o cabeçalho esperado. Use colunas DATA, AGENDAMENTO 1, VALOR, AGENDAMENTO 2 e VALOR.");
  }
  if (!linhas.length) {
    throw new Error("Não encontrei agendamentos com data válida e valor ou descrição nas colunas individuais.");
  }

  return { linhas, ignoradas, avisos };
}
