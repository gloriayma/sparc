import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/db";
import { createSession } from "@/lib/session";

const STARTING_BALANCE_CENTS = Number(process.env.STARTING_BALANCE_CENTS ?? 100000);

export async function GET(req: NextRequest) {
  const appUrl = process.env.APP_URL ?? "http://localhost:3000";
  const back = (err: string) => NextResponse.redirect(`${appUrl}/login?error=${err}`);

  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state");
  const cookieState = (await cookies()).get("oauth_state")?.value;
  if (!code || !state || state !== cookieState) return back("state");

  // Exchange the code for an access token.
  const tokenRes = await fetch("https://discord.com/api/oauth2/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env.DISCORD_CLIENT_ID!,
      client_secret: process.env.DISCORD_CLIENT_SECRET!,
      grant_type: "authorization_code",
      code,
      redirect_uri: `${appUrl}/api/auth/callback`,
    }),
  });
  if (!tokenRes.ok) return back("token");
  const { access_token } = await tokenRes.json();
  const auth = { Authorization: `Bearer ${access_token}` };

  // Who is this?
  const meRes = await fetch("https://discord.com/api/users/@me", { headers: auth });
  if (!meRes.ok) return back("user");
  const me: { id: string; username: string; global_name?: string; avatar?: string } =
    await meRes.json();

  // Optional: require membership in the camp server.
  const guildId = process.env.DISCORD_GUILD_ID;
  if (guildId) {
    const guildsRes = await fetch("https://discord.com/api/users/@me/guilds", {
      headers: auth,
    });
    if (!guildsRes.ok) return back("guilds");
    const guilds: { id: string }[] = await guildsRes.json();
    if (!guilds.some((g) => g.id === guildId)) return back("not-a-member");
  }

  const admins = (process.env.ADMIN_DISCORD_IDS ?? "").split(",").map((s) => s.trim());
  const name = me.global_name || me.username;
  const avatarUrl = me.avatar
    ? `https://cdn.discordapp.com/avatars/${me.id}/${me.avatar}.png?size=64`
    : null;

  const user = await prisma.user.upsert({
    where: { discordId: me.id },
    create: {
      discordId: me.id,
      name,
      avatarUrl,
      balanceCents: STARTING_BALANCE_CENTS,
      isAdmin: admins.includes(me.id),
    },
    update: { name, avatarUrl, isAdmin: admins.includes(me.id) },
  });

  await createSession(user.id);
  return NextResponse.redirect(appUrl);
}
