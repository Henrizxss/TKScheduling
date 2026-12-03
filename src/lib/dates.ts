const TZ = "America/Sao_Paulo";

const toDate = (iso: string) => new Date(iso + "T12:00:00Z");
const toISO = (d: Date) => d.toISOString().slice(0, 10);

export const hojeISO = () => new Date().toLocaleDateString("en-CA", { timeZone: TZ });
export const isISO = (s?: string | null) => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s);

export function addDias(iso: string, n: number) {
  const d = toDate(iso);
  d.setUTCDate(d.getUTCDate() + n);
  return toISO(d);
}
/** Semana de segunda a domingo */
export const inicioSemana = (iso: string) => addDias(iso, -((toDate(iso).getUTCDay() + 6) % 7));
export const fimSemana = (iso: string) => addDias(inicioSemana(iso), 6);
export const inicioMes = (iso: string) => iso.slice(0, 8) + "01";
export function fimMes(iso: string) {
  const d = toDate(inicioMes(iso));
  d.setUTCMonth(d.getUTCMonth() + 1);
  d.setUTCDate(0);
  return toISO(d);
}
export function addMeses(iso: string, n: number) {
  const d = toDate(inicioMes(iso));
  d.setUTCMonth(d.getUTCMonth() + n);
  return toISO(d);
}
export const diffDias = (a: string, b: string) => Math.round((toDate(a).getTime() - toDate(b).getTime()) / 86400000);

export const dataBR = (iso: string) => iso.split("-").reverse().join("/");
export const diaCurto = (iso: string) =>
  toDate(iso).toLocaleDateString("pt-BR", { weekday: "short", timeZone: "UTC" }).replace(".", "");
export const diaLongo = (iso: string) =>
  toDate(iso).toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long", timeZone: "UTC" });
export const mesLabel = (iso: string) =>
  toDate(iso).toLocaleDateString("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" });

export function saudacao() {
  const h = Number(new Date().toLocaleString("en-US", { hour: "numeric", hour12: false, timeZone: TZ })) % 24;
  return h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
}
