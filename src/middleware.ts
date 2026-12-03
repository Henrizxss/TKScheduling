import { jwtVerify } from "jose";
import { NextResponse, type NextRequest } from "next/server";

export async function middleware(req: NextRequest) {
  const token = req.cookies.get("tk_session")?.value;
  let logado = false;
  if (token) {
    try {
      const authSecret = process.env.AUTH_SECRET;
      if (!authSecret || authSecret.length < 32) throw new Error("AUTH_SECRET precisa ter pelo menos 32 caracteres.");
      const { payload } = await jwtVerify(token, new TextEncoder().encode(authSecret));
      logado = typeof payload.sub === "string" && ["admin", "equipe"].includes(String(payload.papel));
    } catch {
      logado = false;
    }
  }
  const naTelaLogin = req.nextUrl.pathname === "/login";
  const naTelaConvite = req.nextUrl.pathname.startsWith("/convite/");
  const naConfiguracaoInicial = req.nextUrl.pathname === "/cadastro";
  if (!logado && !naTelaLogin && !naTelaConvite && !naConfiguracaoInicial) return NextResponse.redirect(new URL("/login", req.url));
  if (logado && (naTelaLogin || naConfiguracaoInicial)) return NextResponse.redirect(new URL("/", req.url));
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg|manifest.webmanifest|assets/).*)"],
};
