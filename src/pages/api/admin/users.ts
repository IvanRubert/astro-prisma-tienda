import type { APIRoute } from "astro";
import { prisma } from "../../../lib/prisma";
import { getSession, isAdmin } from "../../../lib/auth";

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

export const PATCH: APIRoute = async ({ request, cookies }) => {
  const session = await getSession(cookies);
  if (!isAdmin(session.user)) {
    return json({ error: "Acceso restringido." }, 403);
  }

  const body = await request.json();
  const id = Number(body.id);
  const role = body.role === "ROLE_ADMIN" ? "ROLE_ADMIN" : "ROLE_USER";

  if (id === session.user?.id && role !== "ROLE_ADMIN") {
    return json({ error: "No puedes quitarte el rol de administrador a ti mismo." }, 400);
  }

  const user = await prisma.user.update({
    where: { id },
    data: { role },
    select: { id: true, name: true, email: true, role: true },
  });

  return json({ ok: true, user });
};

export const DELETE: APIRoute = async ({ request, cookies }) => {
  const session = await getSession(cookies);
  if (!isAdmin(session.user)) {
    return json({ error: "Acceso restringido." }, 403);
  }

  const body = await request.json();
  const id = Number(body.id);
  if (id === session.user?.id) {
    return json({ error: "No puedes eliminar tu propia cuenta." }, 400);
  }

  await prisma.user.delete({ where: { id } });
  return json({ ok: true });
};
