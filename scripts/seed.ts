import { existsSync } from "node:fs";
import { config } from "dotenv";

const base = [
  { nome: "Lavagem simples", preco: "40.00", duracaoMin: 40 },
  { nome: "Lavagem completa", preco: "80.00", duracaoMin: 90 },
  { nome: "Lavagem detalhada", preco: "150.00", duracaoMin: 150 },
  { nome: "Higienização interna", preco: "180.00", duracaoMin: 180 },
  { nome: "Polimento técnico", preco: "250.00", duracaoMin: 240 },
  { nome: "Cristalização de vidros", preco: "90.00", duracaoMin: 60 },
  { nome: "Vitrificação", preco: "600.00", duracaoMin: 360 },
];

async function main() {
  config({ path: existsSync(".env.local") ? ".env.local" : ".env" });
  const [{ db }, { servicos }] = await Promise.all([import("../src/db"), import("../src/db/schema")]);
  const existentes = await db.select().from(servicos).limit(1);
  if (existentes.length) {
    console.log("Já existem serviços cadastrados. Nada foi alterado.");
    return;
  }
  await db.insert(servicos).values(base);
  console.log(`${base.length} serviços de exemplo cadastrados.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
