import type { APIRoute } from "astro";
import { prisma } from "../../../lib/prisma";
import { getSession, isAdmin } from "../../../lib/auth";

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const VALID_STATUSES = ["CONFIRMED", "PREPARING", "SHIPPED", "DELIVERED", "CANCELLED"];

export const PATCH: APIRoute = async ({ request, cookies }) => {
  const session = await getSession(cookies);
  if (!isAdmin(session.user)) {
    return json({ error: "Acceso restringido." }, 403);
  }

  const body = await request.json();
  const id = Number(body.id);
  const status = String(body.status ?? "");

  if (!VALID_STATUSES.includes(status)) {
    return json({ error: "Estado de pedido inválido." }, 400);
  }

  const order = await prisma.order.update({
    where: { id },
    data: { status },
  });

  return json({ ok: true, order });
};
