"use client";

import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { BarChart3, BookOpenText, CalendarDays, ChevronDown, FileSpreadsheet, KeyRound, LayoutDashboard, LogOut, Sparkles, Users, Wallet } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { sair } from "@/app/actions";
import { cn } from "@/lib/utils";
import { BrandLogo } from "./brand-logo";
import { ThemeToggle } from "./ui";

const itens = [
  { href: "/", label: "Início", icon: LayoutDashboard },
  { href: "/agenda", label: "Agenda", icon: CalendarDays },
  { href: "/clientes", label: "Clientes", icon: Users },
  { href: "/servicos", label: "Serviços", icon: Sparkles },
  { href: "/financeiro", label: "Financeiro", icon: Wallet },
  { href: "/relatorios", label: "Fechamento", icon: BarChart3 },
  { href: "/importar", label: "Importar Excel", icon: FileSpreadsheet },
];

const itemUsuarios = { href: "/usuarios", label: "Equipe", icon: KeyRound };
const itemTutorial = { href: "/tutorial", label: "Tutorial", icon: BookOpenText };

function Logo() {
  return (
    <Link href="/" aria-label="TK Agendamentos - início" className="block w-40 sm:w-44">
      <BrandLogo variant="on-dark" className="w-full" />
    </Link>
  );
}

export function Nav({ isAdmin }: { isAdmin: boolean }) {
  const path = usePathname();
  const ativo = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  const links = isAdmin ? [...itens, itemUsuarios, itemTutorial] : [...itens, itemTutorial];
  const grupos = [
    { id: "atender", label: "Atender", icon: CalendarDays, links: links.filter(({ href }) => ["/", "/agenda", "/clientes"].includes(href)) },
    { id: "gestao", label: "Gestão", icon: BarChart3, links: links.filter(({ href }) => ["/servicos", "/financeiro", "/relatorios"].includes(href)) },
    { id: "mais", label: "Mais", icon: BookOpenText, links: links.filter(({ href }) => ["/usuarios", "/tutorial", "/importar"].includes(href)) },
  ];
  const [grupoAberto, setGrupoAberto] = useState<string | null>(null);

  useEffect(() => {
    setGrupoAberto(null);
  }, [path]);

  useEffect(() => {
    if (!grupoAberto) return;
    const fecharComEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setGrupoAberto(null);
    };
    window.addEventListener("keydown", fecharComEscape);
    return () => window.removeEventListener("keydown", fecharComEscape);
  }, [grupoAberto]);

  return (
    <>
      {/* topo no celular */}
      <header className="flex items-center justify-between bg-ink px-4 py-3 text-white lg:hidden print:hidden">
        <Logo />
        <div className="flex items-center gap-1">
          <ThemeToggle className="btn-icon !text-slate-300 hover:!bg-white/10" />
          <form action={sair}>
            <button aria-label="Sair" className="btn-icon !text-slate-300 hover:!bg-white/10">
              <LogOut size={18} />
            </button>
          </form>
        </div>
      </header>

      {/* menu lateral no computador */}
      <aside className="hidden w-60 shrink-0 flex-col bg-ink p-5 text-white lg:sticky lg:top-0 lg:flex lg:h-screen print:hidden">
        <Logo />
        <nav className="mt-8 flex flex-1 flex-col gap-1">
          {links.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={cn(
                "relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                ativo(href) ? "text-wax" : "text-slate-300 hover:text-white",
              )}
            >
              {ativo(href) && <motion.span layoutId="pill-desktop" className="absolute inset-0 rounded-lg bg-white/10" />}
              <Icon size={18} className="relative" />
              <span className="relative">{label}</span>
            </Link>
          ))}
        </nav>
        <div className="flex items-center justify-between border-t border-white/10 pt-4">
          <ThemeToggle className="btn-icon !text-slate-300 hover:!bg-white/10" />
          <form action={sair}>
            <button className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-300 transition hover:bg-white/10 hover:text-white">
              <LogOut size={16} /> Sair
            </button>
          </form>
        </div>
      </aside>

      {grupoAberto && (
        <button
          type="button"
          aria-label="Fechar menu de navegação"
          onClick={() => setGrupoAberto(null)}
          className="fixed inset-0 z-30 bg-black/20 lg:hidden print:hidden"
        />
      )}
      <nav aria-label="Navegação principal" className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-ink px-2 pt-1.5 text-white shadow-[0_-12px_30px_rgba(11,16,32,.2)] lg:hidden print:hidden" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
        {grupoAberto && (() => {
          const grupo = grupos.find(({ id }) => id === grupoAberto);
          if (!grupo) return null;
          return (
            <div id="mobile-nav-links" role="region" aria-label={`Telas: ${grupo.label}`} className="absolute inset-x-3 bottom-full mb-2 max-h-[45vh] overflow-y-auto rounded-2xl border border-white/10 bg-ink p-3 shadow-2xl">
              <h2 className="mb-2 px-1 text-xs font-semibold uppercase tracking-wide text-slate-400">{grupo.label}</h2>
              <div className="grid grid-cols-2 gap-2">
                {grupo.links.map(({ href, label, icon: Icon }) => (
                  <Link
                    key={href}
                    href={href}
                    aria-current={ativo(href) ? "page" : undefined}
                    onClick={() => setGrupoAberto(null)}
                    className={cn(
                      "flex min-h-12 items-center gap-2 rounded-xl border border-white/10 px-3 text-sm font-medium transition-colors",
                      ativo(href) ? "bg-white/10 text-wax" : "text-slate-200 hover:bg-white/10 hover:text-white",
                    )}
                  >
                    <Icon size={18} className="shrink-0" />
                    <span>{label}</span>
                  </Link>
                ))}
              </div>
            </div>
          );
        })()}
        <div className="grid grid-cols-3 gap-1">
          {grupos.map(({ id, label, icon: Icon, links: grupoLinks }) => {
            const aberto = grupoAberto === id;
            const contemPaginaAtual = grupoLinks.some(({ href }) => ativo(href));
            return (
              <button
                key={id}
                type="button"
                aria-expanded={aberto}
                aria-controls={aberto ? "mobile-nav-links" : undefined}
                onClick={() => setGrupoAberto(aberto ? null : id)}
                className={cn(
                  "flex min-h-12 items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-wax",
                  aberto || contemPaginaAtual ? "text-wax" : "text-slate-300 hover:bg-white/5 hover:text-white",
                )}
              >
                <Icon size={18} />
                <span>{label}</span>
                <ChevronDown size={14} className={cn("transition-transform", aberto && "rotate-180")} />
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
