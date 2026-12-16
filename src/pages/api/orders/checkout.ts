import type { APIRoute } from "astro";
import { prisma } from "../../../lib/prisma";
import { getSession } from "../../../lib/auth";
import { getCartSummary } from "../../../lib/cart";

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

export const POST: APIRoute = async ({ request, cookies }) => {
  const session = await getSession(cookies);

  if (!session.user) {
    return json(
      {
        error: "Debes iniciar sesión para confirmar tu pedido.",
        redirect: "/login?next=/cart",
      },
      401
    );
  }

  if (!session.sessionId) {
    return json({ error: "Tu carrito está vacío." }, 400);
  }

  let shippingAddress = "";
  let notes = "";
  try {
    const body = await request.json();
    shippingAddress = String(body.shippingAddress ?? "").trim();
    notes = String(body.notes ?? "").trim();
  } catch {
    return json({ error: "Datos de envío inválidos." }, 400);
  }

  if (shippingAddress.length < 5) {
    return json(
      { error: "Introduce una dirección de entrega válida (mínimo 5 caracteres)." },
      400
    );
  }

  const summary = await getCartSummary(session.cart);
  if (summary.items.length === 0) {
    return json({ error: "Tu carrito está vacío." }, 400);
  }

  try {
    const order = await prisma.$transaction(async (tx) => {
      for (const item of summary.items) {
        const fresh = await tx.product.findUnique({ where: { id: item.productId } });
        if (!fresh || fresh.stock < item.quantity) {
          throw new Error(
            `Stock insuficiente para ${item.name} (disponible: ${fresh?.stock ?? 0}).`
          );
        }
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { decrement: item.quantity } },
        });
      }

      const created = await tx.order.create({
        data: {
          userId: session.user!.id,
          total: summary.totalPrice,
          status: "CONFIRMED",
          shippingAddress,
          notes: notes || null,
          items: {
            create: summary.items.map((item) => ({
              productId: item.productId,
              productName: item.name,
              unitPrice: item.price,
              quantity: item.quantity,
            })),
          },
        },
        include: { items: true },
      });

      await tx.cartItem.deleteMany({
        where: { userId: session.user!.id },
      });

      await tx.session.update({
        where: { id: session.sessionId! },
        data: { cart: {} },
      });

      return created;
    });

    return json({ ok: true, orderId: order.id, total: order.total });
  } catch (err) {
    return json(
      { error: err instanceof Error ? err.message : "No se pudo procesar el pedido." },
      409
    );
  }
};
