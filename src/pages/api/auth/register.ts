import type { APIRoute } from "astro";
import { prisma } from "../../../lib/prisma";
import { bindSessionUser, hashPassword } from "../../../lib/auth";

export const POST: APIRoute = async ({ request, cookies, redirect }) => {
  const form = await request.formData();
  const name = String(form.get("name") ?? "").trim();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const next = String(form.get("next") ?? "/");

  if (!name || !email || password.length < 6) {
    return redirect(`/register?error=validation&next=${encodeURIComponent(next)}`);
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return redirect(`/register?error=exists&next=${encodeURIComponent(next)}`);
  }

  const user = await prisma.user.create({
    data: {
      name,
      email,
      password: hashPassword(password),
      role: "ROLE_USER",
    },
  });

  await bindSessionUser(cookies, user.id);

  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/";
  return redirect(safeNext);
};
