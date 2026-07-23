import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { price } from "@/lib/lmsr";
import { pct, DEPTH_LABELS } from "@/lib/fmt";

function PriceBar({ p }: { p: number }) {
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-rose-200">
      <div
        className="h-full rounded-full bg-emerald-500"
        style={{ width: `${p * 100}%` }}
      />
    </div>
  );
}

export default async function Home() {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const markets = await prisma.market.findMany({
    orderBy: { createdAt: "desc" },
    include: { creator: true, _count: { select: { trades: true } } },
  });
  const open = markets.filter((m) => m.status === "OPEN");
  const closed = markets.filter((m) => m.status !== "OPEN");

  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h1 className="text-xl font-bold">Open markets</h1>
          <Link
            href="/create"
            className="rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-500"
          >
            + New market
          </Link>
        </div>
        {open.length === 0 && (
          <p className="rounded-xl border border-dashed border-stone-300 p-8 text-center text-stone-500">
            No markets yet. Be the first to create one!
          </p>
        )}
        {open.map((m) => {
          const p = price(m.qYes, m.qNo, m.b);
          return (
            <Link
              key={m.id}
              href={`/market/${m.id}`}
              className="block rounded-xl border border-stone-200 bg-white p-4 shadow-sm transition hover:border-indigo-300 hover:shadow"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1 space-y-2">
                  <p className="font-semibold leading-snug">{m.question}</p>
                  <PriceBar p={p} />
                  <p className="text-xs text-stone-500">
                    {m.creator.name} · {m._count.trades} trades ·{" "}
                    {DEPTH_LABELS[m.b] ?? m.b}
                    {m.closesAt &&
                      ` · closes ${m.closesAt.toLocaleDateString("en-US", { month: "short", day: "numeric" })}`}
                  </p>
                </div>
                <span className="text-2xl font-bold tabular-nums text-emerald-700">
                  {pct(p)}
                </span>
              </div>
            </Link>
          );
        })}
      </section>

      {closed.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-stone-600">Resolved</h2>
          {closed.map((m) => (
            <Link
              key={m.id}
              href={`/market/${m.id}`}
              className="flex items-center justify-between gap-4 rounded-xl border border-stone-200 bg-stone-50 p-4 opacity-80 transition hover:opacity-100"
            >
              <p className="min-w-0 flex-1 font-medium text-stone-600">
                {m.question}
              </p>
              <span
                className={`rounded-full px-2.5 py-0.5 text-sm font-bold ${
                  m.status === "YES"
                    ? "bg-emerald-100 text-emerald-800"
                    : m.status === "NO"
                      ? "bg-rose-100 text-rose-800"
                      : "bg-stone-200 text-stone-600"
                }`}
              >
                {m.status}
              </span>
            </Link>
          ))}
        </section>
      )}
    </div>
  );
}
