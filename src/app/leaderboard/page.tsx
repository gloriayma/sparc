import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { price } from "@/lib/lmsr";
import { bucks } from "@/lib/fmt";

const MEDALS = ["🥇", "🥈", "🥉"];

export default async function LeaderboardPage() {
  const me = await getSessionUser();
  if (!me) redirect("/login");

  const users = await prisma.user.findMany({
    include: {
      positions: { where: { market: { status: "OPEN" } }, include: { market: true } },
    },
  });

  const ranked = users
    .map((u) => {
      const positionsCents = u.positions.reduce((s, pos) => {
        const p = price(pos.market.qYes, pos.market.qNo, pos.market.b);
        return s + Math.round((pos.sharesYes * p + pos.sharesNo * (1 - p)) * 100);
      }, 0);
      return { u, netWorthCents: u.balanceCents + positionsCents };
    })
    .sort((a, b) => b.netWorthCents - a.netWorthCents);

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">Leaderboard</h1>
      <p className="text-sm text-stone-500">
        Net worth = cash + open positions at current prices. Everyone started
        with 1,000.
      </p>
      <div className="divide-y divide-stone-100 rounded-xl border border-stone-200 bg-white shadow-sm">
        {ranked.map(({ u, netWorthCents }, i) => {
          const delta = netWorthCents - 100000;
          return (
            <div
              key={u.id}
              className={`flex items-center gap-3 px-4 py-2.5 ${
                u.id === me.id ? "bg-indigo-50" : ""
              }`}
            >
              <span className="w-8 text-center text-sm font-bold text-stone-400">
                {MEDALS[i] ?? i + 1}
              </span>
              {u.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={u.avatarUrl} alt="" className="h-7 w-7 rounded-full" />
              ) : (
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-stone-200 text-xs font-bold text-stone-500">
                  {u.name[0]?.toUpperCase()}
                </span>
              )}
              <span className="min-w-0 flex-1 truncate text-sm font-medium">
                {u.name}
                {u.id === me.id && (
                  <span className="ml-1 text-xs text-indigo-500">(you)</span>
                )}
              </span>
              <span className="text-sm font-bold tabular-nums">
                {bucks(netWorthCents)}
              </span>
              <span
                className={`w-16 text-right text-xs font-medium tabular-nums ${
                  delta >= 0 ? "text-emerald-600" : "text-rose-600"
                }`}
              >
                {delta >= 0 ? "+" : ""}
                {bucks(delta)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
