"use client";

import { useActionState } from "react";
import { criarPrimeiraConta } from "@/app/actions";

export function PrimeiraContaForm() {
  const [erro, action, pending] = useActionState(criarPrimeiraConta, null);
  return (
    <form action={action} className="space-y-4">
      <label className="block">
        <span className="label">Seu nome</span>
        <input name="nome" required minLength={2} autoComplete="name" className="input" />
      </label>
      <label className="block">
        <span className="label">E-mail</span>
        <input name="email" type="email" required autoComplete="email" className="input" />
      </label>
      <label className="block">
        <span className="label">Senha</span>
        <input name="senha" type="password" required autoComplete="new-password" className="input" />
      </label>
      <label className="block">
        <span className="label">Confirme a senha</span>
        <input name="confirmarSenha" type="password" required autoComplete="new-password" className="input" />
      </label>
      {erro && <p role="alert" className="text-sm font-medium text-red-600">{erro}</p>}
      <button disabled={pending} className="btn btn-primary w-full">{pending ? "Criando conta..." : "Criar conta administradora"}</button>
    </form>
  );
}
