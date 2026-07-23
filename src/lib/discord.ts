// Outbound Discord webhook notifications. Fire-and-forget: a Discord outage
// must never fail a trade.

function appUrl(path: string): string {
  const base = process.env.APP_URL ?? "http://localhost:3000";
  return `${base}${path}`;
}

async function post(content: string) {
  const url = process.env.DISCORD_WEBHOOK_URL;
  if (!url) return;
  try {
    await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content, allowed_mentions: { parse: [] } }),
    });
  } catch (e) {
    console.error("Discord webhook failed:", e);
  }
}

const pct = (p: number) => `${Math.round(p * 100)}%`;

export function notifyNewMarket(m: { id: string; question: string }, creator: string) {
  void post(
    `📈 **New market** by ${creator}: **${m.question}** — 50%\n${appUrl(`/market/${m.id}`)}`
  );
}

export function notifyBigTrade(opts: {
  marketId: string;
  question: string;
  trader: string;
  side: string;
  kind: string;
  spentBucks: number;
  before: number;
  after: number;
}) {
  const { marketId, question, trader, side, kind, spentBucks, before, after } = opts;
  const verb = kind === "BUY" ? "bought" : "sold";
  void post(
    `🔥 **Big trade:** ${trader} ${verb} ${Math.round(spentBucks)} of ${side} on **${question}** — ${pct(before)} → ${pct(after)}\n${appUrl(`/market/${marketId}`)}`
  );
}

export function notifyResolved(opts: {
  marketId: string;
  question: string;
  outcome: string;
  resolver: string;
  paidOutBucks: number;
}) {
  const { marketId, question, outcome, resolver, paidOutBucks } = opts;
  const emoji = outcome === "YES" ? "✅" : outcome === "NO" ? "❌" : "↩️";
  const tail =
    outcome === "VOID"
      ? "trades refunded"
      : `${Math.round(paidOutBucks)} bucks paid out`;
  void post(
    `${emoji} **Resolved ${outcome}** by ${resolver}: **${question}** — ${tail}\n${appUrl(`/market/${marketId}`)}`
  );
}
