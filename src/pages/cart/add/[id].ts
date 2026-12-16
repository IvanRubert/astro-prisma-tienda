import type { APIRoute } from "astro";
import { prisma } from "../../../lib/prisma";
import { ensureSession } from "../../../lib/auth";
import { addProductToCart } from "../../../lib/cart";

/**
 * Ruta clásica /cart/add/[id] equivalente al CartController::add de Symfony.
 */
export const GET: APIRoute = async ({ params, cookies, redirect }) => {
  const id = Number(params.id);
  if (Number.isInteger(id) && id > 0) {
    const product = await prisma.product.findUnique({ where: { id } });
    if (product && product.stock > 0) {
      const session = await ensureSession(cookies);
      await addProductToCart(session, product.id, 1);
    }
  }
  return redirect("/cart");
};
