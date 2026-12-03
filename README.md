# TK Scheduling

Sistema web para loja de polimento e lavagem de carros: agenda, clientes, serviços, financeiro e fechamento semanal.

**Tecnologias:** Next.js 15, TypeScript, Tailwind, Neon (Postgres), Drizzle ORM, Framer Motion, Recharts. Hospedagem na Vercel.

## O que o sistema faz

- **Início**: carros de hoje com troca rápida de status, ganhos/gastos/lucro da semana e do mês, meta mensal, serviços mais vendidos, gráfico das últimas 8 semanas e aviso de agendamentos antigos sem conclusão.
- **Agenda**: navegação por dia, faixa da semana com quantidade de carros, valor previsto e já concluído. Cliente e serviço se preenchem sozinhos (telefone e preço) a partir do que já está cadastrado.
- **Importar Excel (beta)**: importa datas, descrição e valores individuais das colunas `AGENDAMENTO 1/2` do modelo da planilha; ignora os totais e mostra prévia. Datas anteriores a hoje ficam concluídas e entram no financeiro; hoje e datas futuras ficam agendadas. É possível desfazer o último lote, incluindo ganhos e clientes exclusivos dele.
- **Clientes**: criados automaticamente ao agendar. Mostram histórico, carros, total gasto e aviso de quem não volta há mais de 45 dias.
- **Serviços**: catálogo com preço e duração; dá para pausar um serviço sem apagar.
- **Financeiro**: lançamentos de ganhos e gastos por mês, com categorias, forma de pagamento e quadro de gastos por categoria.
- **Fechamento**: resumo semanal (segunda a domingo) dia a dia, comparação com a semana anterior, impressão/PDF e download em CSV para Excel.
- Instalável no celular (PWA), tema claro e escuro, contas com e-mail e senha e convites administrados.

**Regra de ouro do caixa:** quando um agendamento vira **Concluído**, o valor entra sozinho nos ganhos (na data do agendamento). Se voltar para outro status ou for excluído, o ganho some. Gastos e outros ganhos são lançados no Financeiro.

## Como rodar no computador

1. Instale o [Node.js](https://nodejs.org) 20 ou mais novo.
2. Crie um projeto grátis em [neon.tech](https://neon.tech) e copie a connection string (botão **Connect**).
3. Na pasta do projeto, copie `.env.example` para `.env.local` e preencha:
   - `DATABASE_URL`: a string do Neon
   - `AUTH_SECRET`: um texto aleatório com pelo menos 32 caracteres (no PowerShell: `[Convert]::ToBase64String((1..32 | % { Get-Random -Max 256 }))`)
   - `APP_URL`: URL pública do app, opcional em desenvolvimento local
4. No terminal, dentro da pasta:

```bash
npm install
npm run db:push     # cria as tabelas no Neon
npm run db:seed     # (opcional) cadastra serviços de exemplo
npm run dev         # abre em http://localhost:3000
```

A primeira pessoa que criar uma conta em **Criar a primeira conta administradora** será a única administradora inicial; a configuração pública fecha automaticamente depois desse cadastro. O administrador pode abrir **Equipe** e gerar convites de uso único, válidos por 48 horas. As contas compartilham agenda, clientes, serviços e financeiro.

## Publicar na Vercel

1. Suba a pasta para um repositório no GitHub (o `.gitignore` já protege o `.env.local`).
2. Na Vercel: **Add New > Project**, escolha o repositório.
3. Em **Environment Variables**, cadastre `DATABASE_URL`, `AUTH_SECRET` e `APP_URL` (a URL pública do app).
4. Clique em **Deploy**. As tabelas já foram criadas pelo `db:push`, que roda uma vez do seu computador.

## Estrutura

```
src/app/(app)/       páginas: início, agenda, importação, clientes, serviços, financeiro, relatórios
src/app/actions.ts   todas as ações que gravam no banco
src/db/schema.ts     tabelas
src/components/      interface (modais, navegação, gráficos, formulários)
scripts/seed.ts      serviços de exemplo
```

## Ideias para o futuro

Estoque de produtos, vários usuários (dono e funcionário), fotos do antes e depois, lembretes por e-mail.
