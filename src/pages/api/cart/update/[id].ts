import type { APIRoute } from "astro";
import { ensureSession } from "../../../../lib/auth";
import { getCartSummary, updateCartProduct } from "../../../../lib/cart";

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

  let quantity = 1;
  try {
    const body = await request.json();
    quantity = Number(body.quantity);
  } catch {
    return json({ error: "Cuerpo JSON inválido" }, 400);
  }

  if (!Number.isInteger(quantity) || quantity < 0) {
    return json({ error: "Cantidad inválida" }, 400);
  }

  const session = await ensureSession(cookies);
  const nextCart = await updateCartProduct(session, id, quantity);
  const summary = await getCartSummary(nextCart);

  return json({ ok: true, cart: summary, totalItems: summary.totalItems });
};
