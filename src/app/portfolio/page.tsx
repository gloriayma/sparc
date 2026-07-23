import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { price } from "@/lib/lmsr";
import { bucks, pct } from "@/lib/fmt";

export default async function PortfolioPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const positions = await prisma.position.findMany({
    where: { userId: user.id, market: { status: "OPEN" } },
    include: { market: true },
  });

  const rows = positions
    .map((pos) => {
      const p = price(pos.market.qYes, pos.market.qNo, pos.market.b);
      const valueCents = Math.round(
        (pos.sharesYes * p + pos.sharesNo * (1 - p)) * 100
      );
      return { pos, p, valueCents, plCents: valueCents - pos.netSpentCents };
    })
    .filter((r) => r.pos.sharesYes > 0.001 || r.pos.sharesNo > 0.001)
    .sort((a, b) => b.valueCents - a.valueCents);

  const positionsValue = rows.reduce((s, r) => s + r.valueCents, 0);
  const netWorth = user.balanceCents + positionsValue;

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold">Portfolio</h1>

      <div className="grid grid-cols-3 gap-3 text-center">
        {[
          ["Cash", user.balanceCents],
          ["Positions", positionsValue],
          ["Net worth", netWorth],
        ].map(([label, cents]) => (
          <div
            key={label}
            className="rounded-xl border border-stone-200 bg-white p-3 shadow-sm"
          >
            <p className="text-xs font-semibold uppercase tracking-wide text-stone-400">
              {label}
            </p>
            <p className="text-lg font-bold tabular-nums">
              {bucks(cents as number)}
            </p>
          </div>
        ))}
      </div>

      {rows.length === 0 ? (
        <p className="rounded-xl border border-dashed border-stone-300 p-8 text-center text-stone-500">
          No open positions.{" "}
          <Link href="/" className="font-medium text-indigo-600 hover:underline">
            Find a market →
          </Link>
        </p>
      ) : (
        <div className="divide-y divide-stone-100 rounded-xl border border-stone-200 bg-white shadow-sm">
          {rows.map(({ pos, p, valueCents, plCents }) => (
            <Link
              key={pos.marketId}
              href={`/market/${pos.marketId}`}
              className="block px-4 py-3 transition hover:bg-stone-50"
            >
              <div className="flex items-center justify-between gap-3">
                <p className="min-w-0 flex-1 truncate text-sm font-medium">
                  {pos.market.question}
                </p>
                <span className="text-sm tabular-nums text-stone-400">
                  {pct(p)}
                </span>
              </div>
              <div className="mt-1 flex items-center gap-3 text-xs text-stone-500">
                {pos.sharesYes > 0.001 && (
                  <span className="text-emerald-700">
                    {pos.sharesYes.toFixed(1)} YES
                  </span>
                )}
                {pos.sharesNo > 0.001 && (
                  <span className="text-rose-700">
                    {pos.sharesNo.toFixed(1)} NO
                  </span>
                )}
                <span className="ml-auto tabular-nums">
                  worth {bucks(valueCents)}
                </span>
                <span
                  className={`tabular-nums font-medium ${
                    plCents >= 0 ? "text-emerald-600" : "text-rose-600"
                  }`}
                >
                  {plCents >= 0 ? "+" : ""}
                  {bucks(plCents)}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
