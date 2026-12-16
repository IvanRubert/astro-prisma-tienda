import type { APIRoute } from "astro";
import { prisma } from "../../lib/prisma";

export const POST: APIRoute = async ({ request }) => {
  try {
    const body = await request.json();
    const name = String(body.name ?? "").trim();
    const email = String(body.email ?? "").trim();
    const subject = String(body.subject ?? "").trim();
    const message = String(body.message ?? "").trim();

    if (!name || !email || !subject || !message) {
      return new Response(
        JSON.stringify({ error: "Completa todos los campos del formulario." }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    await prisma.contactMessage.create({
      data: { name, email, subject, message },
    });

    return new Response(
      JSON.stringify({ ok: true, message: "Mensaje enviado correctamente. Te responderemos pronto." }),
      { status: 201, headers: { "Content-Type": "application/json" } }
    );
  } catch {
    return new Response(
      JSON.stringify({ error: "No se pudo enviar el mensaje." }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
};
