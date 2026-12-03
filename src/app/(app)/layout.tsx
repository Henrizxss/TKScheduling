import { Nav } from "@/components/nav";
import { lerSessao } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const sessao = await lerSessao();
  return (
    <div className="min-h-screen lg:flex">
      <Nav isAdmin={sessao?.papel === "admin"} />
      <main className="min-w-0 flex-1 px-4 pb-28 pt-6 lg:px-10 lg:pb-10 lg:pt-8 print:p-0">
        <div className="mx-auto max-w-6xl space-y-6">{children}</div>
      </main>
    </div>
  );
}
