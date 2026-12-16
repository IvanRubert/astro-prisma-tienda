import type { APIRoute } from "astro";
import { prisma } from "../../../lib/prisma";
import { bindSessionUser, verifyPassword } from "../../../lib/auth";

export const POST: APIRoute = async ({ request, cookies, redirect }) => {
  const form = await request.formData();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const next = String(form.get("next") ?? "/");

  if (!email || !password) {
    return redirect(`/login?error=missing&next=${encodeURIComponent(next)}`);
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !verifyPassword(password, user.password)) {
    return redirect(`/login?error=invalid&next=${encodeURIComponent(next)}`);
  }

  await bindSessionUser(cookies, user.id);

  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/";
  return redirect(safeNext);
};
