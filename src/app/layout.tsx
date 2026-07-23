import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { getSessionUser } from "@/lib/session";
import { logout } from "@/lib/actions";
import { bucks } from "@/lib/fmt";

export const metadata: Metadata = {
  title: "Sparcket",
  description: "Play-money prediction markets for camp",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();
  return (
    <html lang="en">
      <body>
        <header className="sticky top-0 z-10 border-b border-stone-200 bg-white/90 backdrop-blur">
          <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3">
            <Link href="/" className="text-lg font-bold tracking-tight">
              🏕️ Sparcket
            </Link>
            <nav className="flex gap-3 text-sm font-medium text-stone-600">
              <Link href="/" className="hover:text-stone-900">Markets</Link>
              <Link href="/create" className="hover:text-stone-900">Create</Link>
              <Link href="/portfolio" className="hover:text-stone-900">Portfolio</Link>
              <Link href="/leaderboard" className="hover:text-stone-900">Leaders</Link>
            </nav>
            <div className="ml-auto flex items-center gap-2">
              {user ? (
                <>
                  <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-sm font-semibold text-amber-800">
                    {bucks(user.balanceCents)} ʙ
                  </span>
                  {user.avatarUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={user.avatarUrl}
                      alt=""
                      className="h-7 w-7 rounded-full"
                    />
                  )}
                  <form action={logout}>
                    <button className="text-xs text-stone-400 hover:text-stone-700">
                      Sign out
                    </button>
                  </form>
                </>
              ) : (
                <Link
                  href="/login"
                  className="rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-500"
                >
                  Sign in
                </Link>
              )}
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-3xl px-4 py-6">{children}</main>
      </body>
    </html>
  );
}
