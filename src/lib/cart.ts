import { prisma } from "./prisma";
import { getUserCartMap, type CartMap, type SessionContext } from "./auth";

export interface CartItemDetail {
  productId: number;
  name: string;
  price: number;
  photo: string;
  stock: number;
  categoryName: string;
  quantity: number;
  subtotal: number;
}

export interface CartSummary {
  items: CartItemDetail[];
  totalItems: number;
  subtotal: number;
  shipping: number;
  totalPrice: number;
}

/**
 * Construye el resumen detallado del carrito consultando los productos reales en PostgreSQL.
 */
export async function getCartSummary(cart: CartMap): Promise<CartSummary> {
  const entries = Object.entries(cart)
    .map(([id, qty]) => ({ id: Number(id), qty }))
    .filter((entry) => Number.isInteger(entry.id) && entry.id > 0 && entry.qty > 0);

  if (entries.length === 0) {
    return { items: [], totalItems: 0, subtotal: 0, shipping: 0, totalPrice: 0 };
  }

  const products = await prisma.product.findMany({
    where: { id: { in: entries.map((e) => e.id) } },
    include: { category: true },
  });

  const productById = new Map(products.map((p) => [p.id, p]));
  const items: CartItemDetail[] = [];

  for (const entry of entries) {
    const product = productById.get(entry.id);
    if (!product) continue;
    const quantity = Math.min(entry.qty, Math.max(product.stock, 1));
    const subtotal = Number((product.price * quantity).toFixed(2));
    items.push({
      productId: product.id,
      name: product.name,
      price: product.price,
      photo: product.photo,
      stock: product.stock,
      categoryName: product.category?.name ?? "General",
      quantity,
      subtotal,
    });
  }

  const totalItems = items.reduce((acc, item) => acc + item.quantity, 0);
  const subtotal = Number(
    items.reduce((acc, item) => acc + item.subtotal, 0).toFixed(2)
  );
  const shipping = subtotal >= 45 || subtotal === 0 ? 0 : 4.95;
  const totalPrice = Number((subtotal + shipping).toFixed(2));

  return { items, totalItems, subtotal, shipping, totalPrice };
}

export function countCartItems(cart: CartMap): number {
  return Object.values(cart).reduce((acc, qty) => acc + qty, 0);
}

export async function addProductToCart(
  session: SessionContext & { sessionId: string },
  productId: number,
  quantity = 1
): Promise<CartMap> {
  const qty = Math.max(1, quantity);
  if (session.user) {
    await prisma.cartItem.upsert({
      where: {
        userId_productId: { userId: session.user.id, productId },
      },
      update: { quantity: { increment: qty } },
      create: { userId: session.user.id, productId, quantity: qty },
    });
    return getUserCartMap(session.user.id);
  }

  const key = String(productId);
  const next: CartMap = { ...session.cart };
  next[key] = (next[key] ?? 0) + qty;
  await prisma.session.update({
    where: { id: session.sessionId },
    data: { cart: next },
  });
  return next;
}

export async function updateCartProduct(
  session: SessionContext & { sessionId: string },
  productId: number,
  quantity: number
): Promise<CartMap> {
  if (session.user) {
    if (quantity <= 0) {
      await prisma.cartItem.deleteMany({
        where: { userId: session.user.id, productId },
      });
    } else {
      await prisma.cartItem.upsert({
        where: {
          userId_productId: { userId: session.user.id, productId },
        },
        update: { quantity },
        create: { userId: session.user.id, productId, quantity },
      });
    }
    return getUserCartMap(session.user.id);
  }

  const key = String(productId);
  const next: CartMap = { ...session.cart };
  if (quantity <= 0) {
    delete next[key];
  } else {
    next[key] = quantity;
  }
  await prisma.session.update({
    where: { id: session.sessionId },
    data: { cart: next },
  });
  return next;
}

export async function removeCartProduct(
  session: SessionContext & { sessionId: string },
  productId: number
): Promise<CartMap> {
  if (session.user) {
    await prisma.cartItem.deleteMany({
      where: { userId: session.user.id, productId },
    });
    return getUserCartMap(session.user.id);
  }

  const key = String(productId);
  const next: CartMap = { ...session.cart };
  delete next[key];
  await prisma.session.update({
    where: { id: session.sessionId },
    data: { cart: next },
  });
  return next;
}

export async function clearCart(
  session: SessionContext & { sessionId: string }
): Promise<CartMap> {
  if (session.user) {
    await prisma.cartItem.deleteMany({
      where: { userId: session.user.id },
    });
    return {};
  }

  const empty: CartMap = {};
  await prisma.session.update({
    where: { id: session.sessionId },
    data: { cart: empty },
  });
  return empty;
}
