const ERRORS: Record<string, string> = {
  "not-configured": "Discord login isn't configured.",
  state: "Login expired. Try again.",
  token: "Discord rejected the login.",
  user: "Couldn't fetch your Discord profile.",
  guilds: "Couldn't check server membership.",
  "not-a-member": "Not a member of the camp server.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const devMode =
    !process.env.DISCORD_CLIENT_ID && process.env.NODE_ENV !== "production";

  return (
    <div className="max-w-sm space-y-6">
      <h1>sparcket</h1>

      {error && (
        <p className="text-sm text-[color:var(--accent)]">
          {ERRORS[error] ?? "Login failed."}
        </p>
      )}

      <a href="/api/auth/login" className="inline-block">
        sign in with discord →
      </a>

      {devMode && (
        <form action="/api/auth/dev" method="POST" className="space-y-2 pt-6">
          <input name="name" placeholder="name" required />
          <button className="w-full">enter as test user</button>
        </form>
      )}
    </div>
  );
}
