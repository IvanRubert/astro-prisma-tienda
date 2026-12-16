import type { APIRoute } from "astro";
import { prisma } from "../../../lib/prisma";
import { getSession, isAdmin } from "../../../lib/auth";
import { saveUploadedImage } from "../../../lib/upload";

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

export const POST: APIRoute = async ({ request, cookies }) => {
  const session = await getSession(cookies);
  if (!isAdmin(session.user)) {
    return json({ error: "Acceso restringido a administradores." }, 403);
  }

  try {
    const form = await request.formData();
    const name = String(form.get("name") ?? "").trim();
    const description = String(form.get("description") ?? "").trim();
    const price = Number(form.get("price"));
    const stock = Number(form.get("stock") ?? 20);
    const categoryIdRaw = form.get("categoryId");
    const categoryId = categoryIdRaw ? Number(categoryIdRaw) : null;
    const featured = form.get("featured") === "on" || form.get("featured") === "true";

    const photoFile = form.get("photoFile");
    const uploadedPath =
      photoFile instanceof File ? await saveUploadedImage(photoFile) : null;
    const photoUrl = String(form.get("photo") ?? "").trim();
    const photo = uploadedPath || photoUrl || "/images/prod-1.svg";

    if (!name || !description || !Number.isFinite(price) || price < 0) {
      return json({ error: "Nombre, descripción y precio válidos son obligatorios." }, 400);
    }

    const product = await prisma.product.create({
      data: {
        name,
        description,
        price,
        stock: Number.isInteger(stock) && stock >= 0 ? stock : 20,
        categoryId: categoryId && Number.isInteger(categoryId) ? categoryId : null,
        featured,
        photo,
      },
      include: { category: true },
    });

    return json({ ok: true, product }, 201);
  } catch (err) {
    return json(
      { error: err instanceof Error ? err.message : "Error al crear producto." },
      400
    );
  }
};

export const PUT: APIRoute = async ({ request, cookies }) => {
  const session = await getSession(cookies);
  if (!isAdmin(session.user)) {
    return json({ error: "Acceso restringido a administradores." }, 403);
  }

  try {
    const form = await request.formData();
    const id = Number(form.get("id"));
    if (!Number.isInteger(id) || id <= 0) {
      return json({ error: "ID de producto inválido." }, 400);
    }

    const name = String(form.get("name") ?? "").trim();
    const description = String(form.get("description") ?? "").trim();
    const price = Number(form.get("price"));
    const stock = Number(form.get("stock") ?? 0);
    const categoryIdRaw = form.get("categoryId");
    const categoryId = categoryIdRaw ? Number(categoryIdRaw) : null;
    const featured = form.get("featured") === "on" || form.get("featured") === "true";

    const photoFile = form.get("photoFile");
    const uploadedPath =
      photoFile instanceof File ? await saveUploadedImage(photoFile) : null;
    const photoUrl = String(form.get("photo") ?? "").trim();

    if (!name || !description || !Number.isFinite(price) || price < 0) {
      return json({ error: "Datos de producto inválidos." }, 400);
    }

    const product = await prisma.product.update({
      where: { id },
      data: {
        name,
        description,
        price,
        stock: Number.isInteger(stock) && stock >= 0 ? stock : 0,
        categoryId: categoryId && Number.isInteger(categoryId) ? categoryId : null,
        featured,
        ...(uploadedPath ? { photo: uploadedPath } : photoUrl ? { photo: photoUrl } : {}),
      },
      include: { category: true },
    });

    return json({ ok: true, product });
  } catch (err) {
    return json(
      { error: err instanceof Error ? err.message : "Error al actualizar producto." },
      400
    );
  }
};

export const DELETE: APIRoute = async ({ request, cookies }) => {
  const session = await getSession(cookies);
  if (!isAdmin(session.user)) {
    return json({ error: "Acceso restringido a administradores." }, 403);
  }

  try {
    const body = await request.json();
    const id = Number(body.id);
    if (!Number.isInteger(id) || id <= 0) {
      return json({ error: "ID inválido." }, 400);
    }
    await prisma.product.delete({ where: { id } });
    return json({ ok: true });
  } catch {
    return json({ error: "No se pudo eliminar el producto." }, 400);
  }
};
