import { randomBytes, scrypt as scryptCallback, timingSafeEqual, createHash } from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCallback);

export async function hashSenha(senha: string) {
  const salt = randomBytes(16).toString("hex");
  const key = (await scrypt(senha, salt, 64)) as Buffer;
  return `scrypt$${salt}$${key.toString("hex")}`;
}

export async function verificarSenha(senha: string, hash: string) {
  const [algoritmo, salt, chave] = hash.split("$");
  if (algoritmo !== "scrypt" || !salt || !chave || !/^[a-f0-9]{128}$/i.test(chave)) return false;
  const derivada = (await scrypt(senha, salt, 64)) as Buffer;
  return timingSafeEqual(derivada, Buffer.from(chave, "hex"));
}

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}
