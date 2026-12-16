import type { APIRoute } from "astro";
import { getSession } from "../../../lib/auth";
import { getCartSummary } from "../../../lib/cart";

export const GET: APIRoute = async ({ cookies }) => {
  const session = await getSession(cookies);
  const summary = await getCartSummary(session.cart);
  return new Response(JSON.stringify(summary), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
};
