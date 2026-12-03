import { jwtVerify, SignJWT } from "jose";
import { cookies } from "next/headers";

export const COOKIE_NAME = "tk_session";
export type Papel = "admin" | "equipe";
export type Sessao = { id: number; email: string; papel: Papel };

export const segredo = () => {
  if (!process.env.AUTH_SECRET || process.env.AUTH_SECRET.length < 32) {
    throw new Error("AUTH_SECRET precisa ter pelo menos 32 caracteres.");
  }
  return new TextEncoder().encode(process.env.AUTH_SECRET);
};

export async function criarSessao(usuario: Sessao) {
  const token = await new SignJWT({ email: usuario.email, papel: usuario.papel })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(usuario.id))
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(segredo());
  (await cookies()).set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function encerrarSessao() {
  (await cookies()).delete(COOKIE_NAME);
}

export async function lerSessao(): Promise<Sessao | null> {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, segredo());
    const id = Number(payload.sub);
    const papel = payload.papel;
    if (!Number.isSafeInteger(id) || id < 1 || typeof payload.email !== "string" || (papel !== "admin" && papel !== "equipe")) {
      return null;
    }
    return { id, email: payload.email, papel };
  } catch {
    return null;
  }
}
