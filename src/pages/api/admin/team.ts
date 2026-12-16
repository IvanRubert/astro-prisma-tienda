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
    const designation = String(form.get("designation") ?? "").trim();
    const bio = String(form.get("bio") ?? "").trim();
    const twitter = String(form.get("twitter") ?? "").trim();
    const facebook = String(form.get("facebook") ?? "").trim();
    const linkedin = String(form.get("linkedin") ?? "").trim();

    const photoFile = form.get("photoFile");
    const uploadedPath =
      photoFile instanceof File ? await saveUploadedImage(photoFile) : null;
    const photoUrl = String(form.get("photo") ?? "").trim();
    const photo = uploadedPath || photoUrl || "/images/team-1.svg";

    if (!name || !designation) {
      return json({ error: "Nombre y puesto son obligatorios." }, 400);
    }

    const member = await prisma.team.create({
      data: {
        name,
        designation,
        bio: bio || null,
        photo,
        twitter: twitter || null,
        facebook: facebook || null,
        linkedin: linkedin || null,
      },
    });

    return json({ ok: true, member }, 201);
  } catch (err) {
    return json(
      { error: err instanceof Error ? err.message : "Error al añadir miembro." },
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
    await prisma.team.delete({ where: { id } });
    return json({ ok: true });
  } catch {
    return json({ error: "No se pudo eliminar el miembro." }, 400);
  }
};
