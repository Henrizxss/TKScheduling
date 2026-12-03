import { ArrowRight, BookOpenText, CalendarDays, ChartNoAxesCombined, CircleDollarSign, LayoutDashboard, Lightbulb, Sparkles, Users, UserRoundCog } from "lucide-react";
import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { lerSessao } from "@/lib/auth";

const secoes = [
  {
    href: "/",
    titulo: "Início",
    Icone: LayoutDashboard,
    resumo: "Um resumo rápido de como está a loja.",
    passos: ["Veja ganhos, gastos e lucro da semana e do mês.", "Confira os carros de hoje e os próximos agendamentos.", "Defina uma meta mensal no cartão Meta do mês."],
  },
  {
    href: "/agenda",
    titulo: "Agenda",
    Icone: CalendarDays,
    resumo: "Onde você marca os carros e acompanha cada serviço.",
    passos: ["Toque em Novo agendamento e informe cliente, carro, serviço, data e horário.", "O telefone e o preço podem ser preenchidos pelos dados já cadastrados.", "Atualize o status durante o atendimento; Concluído registra o ganho automaticamente."],
  },
  {
    href: "/clientes",
    titulo: "Clientes",
    Icone: Users,
    resumo: "Cadastro, contato e histórico de quem já levou o carro.",
    passos: ["Um cliente novo também é cadastrado automaticamente ao agendar.", "Abra um cliente para ver observações, veículos e serviços anteriores.", "Edite o telefone ou observações quando precisar."],
  },
  {
    href: "/servicos",
    titulo: "Serviços",
    Icone: Sparkles,
    resumo: "Seu catálogo de serviços, preços e duração.",
    passos: ["Cadastre os serviços mais usados para agilizar os agendamentos.", "Ao escolher um serviço na agenda, o preço sugerido é preenchido.", "Pause um serviço temporariamente sem apagar o histórico."],
  },
  {
    href: "/financeiro",
    titulo: "Financeiro",
    Icone: CircleDollarSign,
    resumo: "Acompanhe entradas e saídas que não vêm automaticamente da agenda.",
    passos: ["Lance gastos como produtos, aluguel ou equipamentos.", "Registre outros ganhos e escolha a categoria e forma de pagamento.", "Ganhos de agendamentos concluídos aparecem aqui sozinhos; não lance de novo."],
  },
  {
    href: "/relatorios",
    titulo: "Fechamento",
    Icone: ChartNoAxesCombined,
    resumo: "Confira o resultado semanal e compare com outras semanas.",
    passos: ["Use as setas para navegar entre semanas.", "Confira o resumo diário, os gastos por categoria e o lucro.", "Baixe o CSV para abrir no Excel ou imprima/salve em PDF."],
  },
];

export default async function TutorialPage() {
  const sessao = await lerSessao();
  const lista = sessao?.papel === "admin"
    ? [
        ...secoes,
        {
          href: "/usuarios",
          titulo: "Equipe",
          Icone: UserRoundCog,
          resumo: "Controle quem pode acessar os dados compartilhados da loja.",
          passos: ["Gere um convite pelo e-mail da pessoa.", "Envie o link manualmente; ele vale por 48 horas e só pode ser usado uma vez.", "A pessoa cria a própria senha. Você pode revogar convites ainda não utilizados."],
        },
      ]
    : secoes;

  return (
    <>
      <PageHeader titulo="Tutorial rápido" sub="O que cada área faz e como usar no dia a dia." />

      <section className="card overflow-hidden border-0 !bg-ink p-5 text-white shadow-lg dark:!bg-panel sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-wax text-ink">
            <BookOpenText size={20} />
          </span>
          <div>
            <h2 className="font-display text-lg font-semibold">Sua rotina em quatro passos</h2>
            <p className="mt-1 text-sm text-slate-300">Configure uma vez e depois acompanhe tudo pela agenda.</p>
          </div>
        </div>
        <ol className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            ["1", "Cadastre os serviços", "Inclua nome e preço em Serviços."],
            ["2", "Marque o carro", "Crie um agendamento com cliente e horário."],
            ["3", "Atualize o status", "Ao concluir, o ganho entra automaticamente."],
            ["4", "Confira o resultado", "Veja o caixa e feche a semana em Relatórios."],
          ].map(([numero, titulo, texto]) => (
            <li key={numero} className="rounded-xl border border-white/10 bg-white/5 p-3">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-wax font-semibold text-ink">{numero}</span>
              <h3 className="mt-3 text-sm font-semibold">{titulo}</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">{texto}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="abas-title">
        <div className="mb-3 flex items-center gap-2">
          <Lightbulb size={18} className="text-iris" />
          <h2 id="abas-title" className="font-display text-xl font-semibold">O que você encontra em cada aba</h2>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {lista.map(({ href, titulo, Icone, resumo, passos }) => (
            <article key={href} className="card flex h-full flex-col p-4 sm:p-5">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-iris/10 text-iris dark:bg-iris/15">
                  <Icone size={19} />
                </span>
                <div>
                  <h3 className="font-display text-lg font-semibold">{titulo}</h3>
                  <p className="muted text-xs leading-relaxed">{resumo}</p>
                </div>
              </div>
              <ol className="mt-4 flex-1 space-y-2 text-sm leading-relaxed">
                {passos.map((passo, index) => (
                  <li key={passo} className="flex gap-2">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-sky/15 text-[11px] font-semibold text-ink dark:text-sky">{index + 1}</span>
                    <span>{passo}</span>
                  </li>
                ))}
              </ol>
              <Link href={href} className="mt-4 inline-flex min-h-11 items-center gap-1 self-start rounded-lg px-2 text-sm font-semibold text-ink transition hover:bg-ink/5 dark:text-wax dark:hover:bg-white/10">
                Abrir {titulo} <ArrowRight size={15} />
              </Link>
            </article>
          ))}
        </div>
      </section>

      <aside className="rounded-2xl border border-coral/25 bg-coral/10 p-4 text-sm leading-relaxed">
        <strong>Dica para o caixa:</strong> o ganho de um agendamento só existe enquanto ele estiver como <strong>Concluído</strong>. Se mudar o status ou excluir o agendamento, esse ganho também é removido.
      </aside>
    </>
  );
}
