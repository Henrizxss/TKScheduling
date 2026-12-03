import { and, eq, gt } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BrandLogo } from "@/components/brand-logo";
import { ConcluirCadastroForm } from "@/components/concluir-cadastro-form";
import { db } from "@/db";
import { convites } from "@/db/schema";
import { hashToken } from "@/lib/password";

export const dynamic = "force-dynamic";

export default async function ConvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[a-f0-9]{64}$/i.test(token)) notFound();
  const [convite] = await db
    .select({ email: convites.email })
    .from(convites)
    .where(and(eq(convites.tokenHash, hashToken(token)), gt(convites.expiraEm, new Date())))
    .limit(1);

  return (
    <main className="flex min-h-screen items-center justify-center bg-ink p-4">
      <section className="w-full max-w-sm space-y-5 rounded-2xl bg-white p-7 shadow-2xl dark:bg-panel">
        <div className="space-y-4">
          <BrandLogo className="mx-auto w-full max-w-[260px]" />
          <div>
            <h1 className="font-display text-xl font-semibold">Criar acesso à equipe</h1>
            {convite ? (
              <p className="muted mt-1 text-sm">Convite para <strong>{convite.email}</strong></p>
            ) : (
              <p className="mt-2 text-sm text-red-600">Este convite é inválido, expirou ou já foi usado.</p>
            )}
          </div>
        </div>
        {convite ? <ConcluirCadastroForm token={token} /> : <Link className="btn btn-primary block text-center" href="/login">Ir para o login</Link>}
      </section>
    </main>
  );
}
