export function mascaraTelefone(valor: string) {
  const digitos = valor.replace(/\D/g, "").slice(0, 11);
  if (digitos.length <= 2) return digitos ? `(${digitos}` : "";
  if (digitos.length <= 10) {
    const base = `(${digitos.slice(0, 2)}) ${digitos.slice(2)}`;
    return digitos.length > 6 ? `${base.slice(0, -4)}-${base.slice(-4)}` : base;
  }
  return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 7)}-${digitos.slice(7)}`;
}

export function mascaraPlaca(valor: string) {
  return valor.replace(/[^a-z0-9]/gi, "").slice(0, 7).toUpperCase();
}

export function mascaraMoeda(valor: string) {
  const digitos = valor.replace(/\D/g, "").slice(0, 10);
  if (!digitos) return "";
  return (Number(digitos) / 100).toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}
