import { redirect } from "next/navigation";
import Link from "next/link";
import { BrandLogo } from "@/components/brand-logo";
import { PrimeiraContaForm } from "@/components/primeira-conta-form";
import { db } from "@/db";
import { usuarios } from "@/db/schema";

export const dynamic = "force-dynamic";

export default async function CadastroPage() {
  const [conta] = await db.select({ id: usuarios.id }).from(usuarios).limit(1);
  if (conta) redirect("/login");

  return (
    <main className="flex min-h-screen items-center justify-center bg-ink p-4">
      <section className="w-full max-w-sm space-y-5 rounded-2xl bg-white p-7 shadow-2xl dark:bg-panel">
        <div className="space-y-4">
          <BrandLogo className="mx-auto w-full max-w-[260px]" />
          <div>
            <h1 className="font-display text-xl font-semibold">Configuração inicial</h1>
            <p className="muted mt-1 text-sm">Crie a primeira conta, que será a administradora do TK Agendamentos.</p>
          </div>
        </div>
        <PrimeiraContaForm />
        <Link href="/login" className="muted block text-center text-sm hover:underline">Voltar para o login</Link>
      </section>
    </main>
  );
}
