import type { APIRoute } from "astro";
import { prisma } from "../../../lib/prisma";

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

/**
 * GET /api/show/[id]
 * Equivalente a ApiController::show de Symfony: devuelve los datos del producto en JSON.
 */
export const GET: APIRoute = async ({ params }) => {
  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return json([], 404);
  }

  const product = await prisma.product.findUnique({
    where: { id },
    include: { category: true },
  });

  if (!product) {
    return json([], 404);
  }

  return json({
    id: product.id,
    name: product.name,
    description: product.description,
    price: product.price,
    photo: product.photo,
    stock: product.stock,
    category: product.category?.name ?? "General",
  });
};
