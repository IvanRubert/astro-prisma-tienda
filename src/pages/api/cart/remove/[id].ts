import type { APIRoute } from "astro";
import { ensureSession } from "../../../../lib/auth";
import { getCartSummary, removeCartProduct } from "../../../../lib/cart";

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

async function handleRemove(idParam: string | undefined, cookies: Parameters<APIRoute>[0]["cookies"]) {
  const id = Number(idParam);
  if (!Number.isInteger(id) || id <= 0) {
    return json({ error: "Producto inválido" }, 400);
  }

  const session = await ensureSession(cookies);
  const nextCart = await removeCartProduct(session, id);
  const summary = await getCartSummary(nextCart);

  return json({ ok: true, cart: summary, totalItems: summary.totalItems });
}

export const POST: APIRoute = async ({ params, cookies }) =>
  handleRemove(params.id, cookies);

export const DELETE: APIRoute = async ({ params, cookies }) =>
  handleRemove(params.id, cookies);
