import crypto from "node:crypto";
import type { AstroCookies } from "astro";
import { prisma } from "./prisma";

export const SESSION_COOKIE = "fauna_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 14; // 14 días

function getSecret(): string {
  return (
    (typeof import.meta !== "undefined" && import.meta.env?.SESSION_SECRET) ||
    process.env.SESSION_SECRET ||
    "fauna-studio-tienda-animales-2026"
  );
}

/**
 * Genera un hash seguro con salt aleatorio usando scrypt.
 */
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

/**
 * Verifica una contraseña frente al hash almacenado.
 */
export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hashHex] = stored.split(":");
  if (!salt || !hashHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const hashBuf = Buffer.from(hashHex, "hex");
  if (derived.length !== hashBuf.length) return false;
  return crypto.timingSafeEqual(derived, hashBuf);
}

function signSessionId(sessionId: string): string {
  const sig = crypto
    .createHmac("sha256", getSecret())
    .update(sessionId)
    .digest("hex");
  return `${sessionId}.${sig}`;
}

function verifySignedToken(token: string | undefined): string | null {
  if (!token) return null;
  const idx = token.lastIndexOf(".");
  if (idx <= 0) return null;
  const sessionId = token.slice(0, idx);
  const sig = token.slice(idx + 1);
  const expected = crypto
    .createHmac("sha256", getSecret())
    .update(sessionId)
    .digest("hex");
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  return sessionId;
}

export type CartMap = Record<string, number>;

export interface SessionContext {
  sessionId: string | null;
  user: {
    id: number;
    email: string;
    name: string;
    role: string;
  } | null;
  cart: CartMap;
}

export function normalizeCart(raw: unknown): CartMap {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const result: CartMap = {};
  for (const [key, val] of Object.entries(raw)) {
    const qty = Number(val);
    if (Number.isInteger(qty) && qty > 0) {
      result[key] = qty;
    }
  }
  return result;
}

export async function getUserCartMap(userId: number): Promise<CartMap> {
  const rows = await prisma.cartItem.findMany({
    where: { userId },
    select: { productId: true, quantity: true },
  });
  const map: CartMap = {};
  for (const r of rows) {
    if (r.quantity > 0) map[String(r.productId)] = r.quantity;
  }
  return map;
}

/**
 * Lee la sesión actual desde cookie y base de datos.
 * Si hay usuario autenticado, su carrito proviene exclusivamente de sus filas CartItem en BD.
 */
export async function getSession(cookies: AstroCookies): Promise<SessionContext> {
  const rawToken = cookies.get(SESSION_COOKIE)?.value;
  const sessionId = verifySignedToken(rawToken);
  if (!sessionId) {
    return { sessionId: null, user: null, cart: {} };
  }

  const record = await prisma.session.findUnique({
    where: { id: sessionId },
    include: {
      user: {
        select: { id: true, email: true, name: true, role: true },
      },
    },
  });

  if (!record || record.expiresAt < new Date()) {
    if (record) {
      await prisma.session.delete({ where: { id: sessionId } }).catch(() => {});
    }
    cookies.delete(SESSION_COOKIE, { path: "/" });
    return { sessionId: null, user: null, cart: {} };
  }

  const cart = record.user
    ? await getUserCartMap(record.user.id)
    : normalizeCart(record.cart);

  return {
    sessionId: record.id,
    user: record.user,
    cart,
  };
}

/**
 * Obtiene o crea una sesión persistente en PostgreSQL y fija la cookie firmada.
 */
export async function ensureSession(
  cookies: AstroCookies
): Promise<SessionContext & { sessionId: string }> {
  const current = await getSession(cookies);
  if (current.sessionId) {
    return current as SessionContext & { sessionId: string };
  }

  const id = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  await prisma.session.create({
    data: {
      id,
      cart: {},
      expiresAt,
    },
  });

  cookies.set(SESSION_COOKIE, signSessionId(id), {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    maxAge: SESSION_TTL_MS / 1000,
  });

  return {
    sessionId: id,
    user: null,
    cart: {},
  };
}

/**
 * Asocia un usuario a una sesión nueva tras login/registro, transfiriendo solo
 * un eventual carrito anónimo de invitado a su propio carrito CartItem.
 */
export async function bindSessionUser(
  cookies: AstroCookies,
  userId: number
): Promise<void> {
  const current = await getSession(cookies);

  if (current.sessionId && !current.user) {
    const guestEntries = Object.entries(current.cart)
      .map(([id, qty]) => ({ productId: Number(id), qty }))
      .filter((e) => Number.isInteger(e.productId) && e.productId > 0 && e.qty > 0);

    for (const entry of guestEntries) {
      const exists = await prisma.product.findUnique({
        where: { id: entry.productId },
        select: { id: true },
      });
      if (!exists) continue;
      await prisma.cartItem.upsert({
        where: { userId_productId: { userId, productId: entry.productId } },
        update: { quantity: { increment: entry.qty } },
        create: { userId, productId: entry.productId, quantity: entry.qty },
      });
    }

    await prisma.session.delete({ where: { id: current.sessionId } }).catch(() => {});
  } else if (current.sessionId) {
    await prisma.session.delete({ where: { id: current.sessionId } }).catch(() => {});
  }

  const newId = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  await prisma.session.create({
    data: {
      id: newId,
      userId,
      cart: {},
      expiresAt,
    },
  });

  cookies.set(SESSION_COOKIE, signSessionId(newId), {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    maxAge: SESSION_TTL_MS / 1000,
  });
}

/**
 * Cierra la sesión destruyendo el registro de sesión y limpiando la cookie del navegador
 * para que ningún otro usuario herede el carrito en el mismo navegador.
 */
export async function destroySession(cookies: AstroCookies): Promise<void> {
  const rawToken = cookies.get(SESSION_COOKIE)?.value;
  const sessionId = verifySignedToken(rawToken);
  if (sessionId) {
    await prisma.session.delete({ where: { id: sessionId } }).catch(() => {});
  }
  cookies.delete(SESSION_COOKIE, { path: "/" });
}

export function isAdmin(user: SessionContext["user"]): boolean {
  return user?.role === "ROLE_ADMIN";
}
