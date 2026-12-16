import type { APIRoute } from "astro";
import { prisma } from "../../../../lib/prisma";
import { ensureSession } from "../../../../lib/auth";
import { addProductToCart, getCartSummary } from "../../../../lib/cart";

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

export const POST: APIRoute = async ({ params, request, cookies }) => {
  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return json({ error: "Producto inválido" }, 400);
  }

  const product = await prisma.product.findUnique({
    where: { id },
    include: { category: true },
  });

  if (!product) {
    return json({ error: "Producto no encontrado" }, 404);
  }

  if (product.stock <= 0) {
    return json({ error: "Producto sin stock disponible" }, 409);
  }

  let quantity = 1;
  try {
    const body = await request.json();
    if (body && Number.isInteger(Number(body.quantity)) && Number(body.quantity) > 0) {
      quantity = Number(body.quantity);
    }
  } catch {
    // Cuerpo vacío -> cantidad 1 por defecto
  }

  const session = await ensureSession(cookies);
  const nextCart = await addProductToCart(session, product.id, quantity);
  const summary = await getCartSummary(nextCart);

  return json({
    ok: true,
    product: {
      id: product.id,
      name: product.name,
      price: product.price,
      photo: product.photo,
      category: product.category?.name ?? "General",
    },
    totalItems: summary.totalItems,
    cart: summary,
  });
};
