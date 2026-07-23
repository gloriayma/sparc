import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { price } from "@/lib/lmsr";
import { bucks, pct, DEPTH_LABELS } from "@/lib/fmt";
import TradePanel from "./trade-panel";
import ResolvePanel from "./resolve-panel";

export default async function MarketPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const { id } = await params;

  const market = await prisma.market.findUnique({
    where: { id },
    include: { creator: true },
  });
  if (!market) notFound();

  const [position, trades] = await Promise.all([
    prisma.position.findUnique({
      where: { userId_marketId: { userId: user.id, marketId: id } },
    }),
    prisma.trade.findMany({
      where: { marketId: id },
      orderBy: { createdAt: "desc" },
      take: 20,
      include: { user: true },
    }),
  ]);

  const p = price(market.qYes, market.qNo, market.b);
  const tradingOpen =
    market.status === "OPEN" &&
    (!market.closesAt || market.closesAt > new Date());
  const canResolve =
    market.status === "OPEN" && (market.creatorId === user.id || user.isAdmin);

  return (
    <div className="space-y-6">
      <div className="space-y-3 rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
        <div className="flex items-start justify-between gap-4">
          <h1 className="text-lg font-bold leading-snug">{market.question}</h1>
          <div className="text-right">
            <p
              className={`text-4xl font-bold tabular-nums ${
                market.status === "NO" ? "text-rose-700" : "text-emerald-700"
              }`}
            >
              {market.status === "OPEN" || market.status === "VOID"
                ? pct(p)
                : market.status}
            </p>
            <p className="text-xs text-stone-400">
              {market.status === "OPEN" ? "chance" : "final"}
            </p>
          </div>
        </div>

        <div className="h-2 w-full overflow-hidden rounded-full bg-rose-200">
          <div
            className="h-full rounded-full bg-emerald-500"
            style={{ width: `${p * 100}%` }}
          />
        </div>

        <p className="text-xs text-stone-500">
          by {market.creator.name} · {DEPTH_LABELS[market.b] ?? market.b}
          {market.closesAt &&
            ` · trading ${market.closesAt > new Date() ? "closes" : "closed"} ${market.closesAt.toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}`}
          {market.status !== "OPEN" && " · resolved"}
        </p>

        <div className="rounded-lg bg-stone-50 p-3 text-sm text-stone-600">
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-stone-400">
            Resolution criteria
          </p>
          {market.criteria}
        </div>

        {position && (position.sharesYes > 0.001 || position.sharesNo > 0.001) && (
          <p className="text-sm">
            <span className="font-semibold">Your position:</span>{" "}
            {position.sharesYes > 0.001 && (
              <span className="text-emerald-700">
                {position.sharesYes.toFixed(1)} YES
              </span>
            )}
            {position.sharesYes > 0.001 && position.sharesNo > 0.001 && " · "}
            {position.sharesNo > 0.001 && (
              <span className="text-rose-700">
                {position.sharesNo.toFixed(1)} NO
              </span>
            )}
          </p>
        )}
      </div>

      {tradingOpen && (
        <TradePanel
          marketId={market.id}
          qYes={market.qYes}
          qNo={market.qNo}
          b={market.b}
          balanceCents={user.balanceCents}
          sharesYes={position?.sharesYes ?? 0}
          sharesNo={position?.sharesNo ?? 0}
        />
      )}

      {canResolve && <ResolvePanel marketId={market.id} />}

      {trades.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-sm font-bold uppercase tracking-wide text-stone-500">
            Recent trades
          </h2>
          <div className="divide-y divide-stone-100 rounded-xl border border-stone-200 bg-white text-sm shadow-sm">
            {trades.map((t) => (
              <div key={t.id} className="flex items-center gap-2 px-4 py-2">
                <span className="font-medium">{t.user.name}</span>
                <span className="text-stone-500">
                  {t.kind === "BUY" ? "bought" : "sold"}{" "}
                  {t.shares.toFixed(1)}{" "}
                  <span
                    className={
                      t.side === "YES" ? "text-emerald-700" : "text-rose-700"
                    }
                  >
                    {t.side}
                  </span>{" "}
                  for {bucks(Math.abs(t.costCents))}
                </span>
                <span className="ml-auto tabular-nums text-stone-400">
                  → {pct(t.priceAfter)}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
