import { asc, gt } from "drizzle-orm";
import { redirect } from "next/navigation";
import { ConviteForm } from "@/components/convite-form";
import { PageHeader } from "@/components/page-header";
import { DeleteButton } from "@/components/ui";
import { revogarConvite } from "@/app/actions";
import { db } from "@/db";
import { convites, usuarios } from "@/db/schema";
import { lerSessao } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function UsuariosPage() {
  const sessao = await lerSessao();
  if (sessao?.papel !== "admin") redirect("/");
  const [lista, convitesAtivos] = await Promise.all([
    db.select().from(usuarios).orderBy(asc(usuarios.nome)),
    db.select().from(convites).where(gt(convites.expiraEm, new Date())).orderBy(asc(convites.email)),
  ]);

  return (
    <>
      <PageHeader titulo="Equipe" sub="Gerencie quem pode acessar os dados compartilhados da loja." />
      <section className="card space-y-4 p-5">
        <div>
          <h2 className="font-display text-lg font-semibold">Convidar alguém</h2>
          <p className="muted mt-1 text-sm">O link expira em 48 horas e só pode ser usado uma vez.</p>
        </div>
        <ConviteForm />
      </section>
      <section className="card p-5">
        <h2 className="font-display text-lg font-semibold">Contas cadastradas</h2>
        <div className="mt-3 divide-y divide-ink/10 dark:divide-white/10">
          {lista.map((usuario) => (
            <div key={usuario.id} className="flex items-center justify-between gap-3 py-3">
              <div>
                <p className="font-medium">{usuario.nome}</p>
                <p className="muted text-sm">{usuario.email}</p>
              </div>
              <span className="chip">{usuario.papel === "admin" ? "Administrador" : "Equipe"}</span>
            </div>
          ))}
        </div>
      </section>
      {convitesAtivos.length > 0 && (
        <section className="card p-5">
          <h2 className="font-display text-lg font-semibold">Convites pendentes</h2>
          <div className="mt-3 divide-y divide-ink/10 dark:divide-white/10">
            {convitesAtivos.map((convite) => (
              <div key={convite.id} className="flex items-center justify-between gap-3 py-3">
                <div>
                  <p className="font-medium">{convite.email}</p>
                  <p className="muted text-xs">Expira em {convite.expiraEm.toLocaleString("pt-BR")}</p>
                </div>
                <DeleteButton action={revogarConvite} id={convite.id} texto={`Revogar convite para ${convite.email}?`} />
              </div>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
