const ERRORS: Record<string, string> = {
  "not-configured":
    "Discord login isn't configured yet — set DISCORD_CLIENT_ID and DISCORD_CLIENT_SECRET.",
  state: "Login expired or was tampered with. Try again.",
  token: "Discord rejected the login. Try again.",
  user: "Couldn't fetch your Discord profile. Try again.",
  guilds: "Couldn't check your server membership. Try again.",
  "not-a-member": "You need to be a member of the camp Discord server to join.",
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
    <div className="mx-auto mt-16 max-w-sm space-y-6 text-center">
      <div className="space-y-2">
        <p className="text-5xl">🏕️</p>
        <h1 className="text-2xl font-bold">Sparcket</h1>
        <p className="text-stone-500">
          Bet camp-bucks on what happens this summer. Everyone starts with
          1,000. No refills — spend wisely.
        </p>
      </div>

      {error && (
        <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">
          {ERRORS[error] ?? "Login failed. Try again."}
        </p>
      )}

      <a
        href="/api/auth/login"
        className="block rounded-xl bg-indigo-600 px-4 py-3 font-semibold text-white shadow hover:bg-indigo-500"
      >
        Sign in with Discord
      </a>

      {devMode && (
        <form
          action="/api/auth/dev"
          method="POST"
          className="space-y-2 rounded-xl border border-dashed border-amber-300 bg-amber-50 p-4 text-left"
        >
          <p className="text-xs font-semibold uppercase tracking-wide text-amber-700">
            Dev mode (Discord not configured)
          </p>
          <input
            name="name"
            placeholder="Pick a name"
            required
            className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
          />
          <button className="w-full rounded-lg bg-amber-500 px-3 py-2 text-sm font-semibold text-white hover:bg-amber-400">
            Enter as test user
          </button>
        </form>
      )}
    </div>
  );
}
