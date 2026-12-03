"use client";

import { useActionState } from "react";
import { entrar } from "@/app/actions";
import { BrandLogo } from "@/components/brand-logo";
import Link from "next/link";

export default function Login() {
  const [erro, action, pending] = useActionState(entrar, null as string | null);
  return (
    <main className="flex min-h-screen items-center justify-center bg-ink p-4">
      <form action={action} className="w-full max-w-sm space-y-5 rounded-2xl bg-white p-7 shadow-2xl dark:bg-panel">
        <div className="space-y-3 text-center">
          <BrandLogo className="mx-auto w-full max-w-[260px]" />
          <h1 className="sr-only">Acessar TK Agendamentos</h1>
          <p className="muted text-sm">Acesse a agenda e o caixa da equipe</p>
        </div>
        <label className="block">
          <span className="label">E-mail</span>
          <input name="email" type="email" required autoFocus autoComplete="username" className="input" />
        </label>
        <label className="block">
          <span className="label">Senha</span>
          <input name="senha" type="password" required autoComplete="current-password" className="input" />
        </label>
        {erro && <p role="alert" className="text-sm font-medium text-red-600">{erro}</p>}
        <button disabled={pending} className="btn btn-primary w-full">
          {pending ? "Entrando..." : "Entrar"}
        </button>
        <p className="muted text-center text-xs">O acesso da equipe é feito por convite do administrador.</p>
        <Link href="/cadastro" className="block text-center text-sm font-medium text-wax hover:underline">Criar a primeira conta administradora</Link>
      </form>
    </main>
  );
}
