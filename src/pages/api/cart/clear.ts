import type { APIRoute } from "astro";
import { ensureSession } from "../../../lib/auth";
import { clearCart, getCartSummary } from "../../../lib/cart";

export const POST: APIRoute = async ({ cookies }) => {
  const session = await ensureSession(cookies);
  const nextCart = await clearCart(session);
  const summary = await getCartSummary(nextCart);
  return new Response(
    JSON.stringify({ ok: true, cart: summary, totalItems: 0 }),
    { status: 200, headers: { "Content-Type": "application/json" } }
  );
};
