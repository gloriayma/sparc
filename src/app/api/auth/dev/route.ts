import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { createSession } from "@/lib/session";

// Local-testing login, active only when Discord OAuth is not configured
// and we're not in production. Lets you try the app before creating a
// Discord application.
export async function POST(req: NextRequest) {
  const enabled =
    !process.env.DISCORD_CLIENT_ID && process.env.NODE_ENV !== "production";
  if (!enabled) return NextResponse.json({ error: "disabled" }, { status: 403 });

  const form = await req.formData();
  const name = String(form.get("name") ?? "").trim().slice(0, 32);
  if (!name) return NextResponse.redirect(new URL("/login", req.url));

  const user = await prisma.user.upsert({
    where: { discordId: `dev:${name.toLowerCase()}` },
    create: { discordId: `dev:${name.toLowerCase()}`, name },
    update: {},
  });
  await createSession(user.id);
  return NextResponse.redirect(new URL("/", req.url));
}
