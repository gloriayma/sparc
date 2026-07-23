import { NextResponse } from "next/server";
import { cookies } from "next/headers";

export async function GET() {
  const clientId = process.env.DISCORD_CLIENT_ID;
  if (!clientId) {
    return NextResponse.redirect(
      new URL("/login?error=not-configured", process.env.APP_URL ?? "http://localhost:3000")
    );
  }
  const appUrl = process.env.APP_URL ?? "http://localhost:3000";
  const state = crypto.randomUUID();
  (await cookies()).set("oauth_state", state, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 600,
    path: "/",
  });

  const scope = process.env.DISCORD_GUILD_ID ? "identify guilds" : "identify";
  const params = new URLSearchParams({
    client_id: clientId,
    response_type: "code",
    redirect_uri: `${appUrl}/api/auth/callback`,
    scope,
    state,
  });
  return NextResponse.redirect(`https://discord.com/oauth2/authorize?${params}`);
}
