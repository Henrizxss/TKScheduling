"use client";

import { useActionState } from "react";
import { criarConvite } from "@/app/actions";

export function ConviteForm() {
  const [estado, action, pending] = useActionState(criarConvite, {});
  return (
    <form action={action} className="space-y-3">
      <label className="block">
        <span className="label">E-mail da pessoa</span>
        <input name="email" type="email" required className="input" placeholder="pessoa@exemplo.com" />
      </label>
      <button disabled={pending} className="btn btn-primary">{pending ? "Gerando..." : "Gerar convite"}</button>
      {estado.error && <p role="alert" className="text-sm font-medium text-red-600">{estado.error}</p>}
      {estado.url && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3">
          <p className="text-sm font-medium">Convite válido por 48 horas e utilizável uma vez.</p>
          <input aria-label="Link de convite" readOnly value={estado.url} className="input mt-2 text-xs" onFocus={(event) => event.currentTarget.select()} />
          <p className="muted mt-2 text-xs">Copie e envie este link diretamente à pessoa convidada.</p>
        </div>
      )}
    </form>
  );
}
