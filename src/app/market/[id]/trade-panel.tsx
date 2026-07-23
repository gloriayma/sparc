"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { trade } from "@/lib/actions";
import * as lmsr from "@/lib/lmsr";
import { pct } from "@/lib/fmt";

const QUICK_BUYS = [10, 25, 50, 100];

export default function TradePanel(props: {
  marketId: string;
  qYes: number;
  qNo: number;
  b: number;
  balanceCents: number;
  sharesYes: number;
  sharesNo: number;
}) {
  const { marketId, qYes, qNo, b, balanceCents, sharesYes, sharesNo } = props;
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [kind, setKind] = useState<"BUY" | "SELL">("BUY");
  const [side, setSide] = useState<lmsr.Side>("YES");
  const [amount, setAmount] = useState(""); // BUY: bucks; SELL: shares
  const [error, setError] = useState<string | null>(null);

  const amt = parseFloat(amount);
  const held = side === "YES" ? sharesYes : sharesNo;

  // Live preview, same math the server runs.
  let preview: string | null = null;
  if (Number.isFinite(amt) && amt > 0) {
    if (kind === "BUY") {
      const shares = lmsr.sharesForSpend(qYes, qNo, b, side, amt);
      const next = lmsr.applyShares(qYes, qNo, side, shares);
      preview = `≈ ${shares.toFixed(1)} shares · price → ${pct(lmsr.price(next.qYes, next.qNo, b))} · pays ${shares.toFixed(0)} if ${side}`;
    } else if (amt <= held + 1e-6) {
      const proceeds = lmsr.proceedsForSale(qYes, qNo, b, side, Math.min(amt, held));
      const next = lmsr.applyShares(qYes, qNo, side, -Math.min(amt, held));
      preview = `≈ ${proceeds.toFixed(2)} bucks · price → ${pct(lmsr.price(next.qYes, next.qNo, b))}`;
    }
  }

  function submit() {
    if (!Number.isFinite(amt) || amt <= 0) return;
    setError(null);
    startTransition(async () => {
      const res = await trade(
        marketId,
        side,
        kind,
        kind === "BUY" ? Math.round(amt * 100) : amt
      );
      if (!res.ok) setError(res.error);
      else {
        setAmount("");
        router.refresh();
      }
    });
  }

  const tab = (active: boolean) =>
    `flex-1 rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
      active ? "bg-white shadow" : "text-stone-500 hover:text-stone-800"
    }`;

  return (
    <div className="space-y-3 rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
      <div className="flex gap-1 rounded-lg bg-stone-100 p-1">
        <button className={tab(kind === "BUY")} onClick={() => setKind("BUY")}>
          Buy
        </button>
        <button
          className={tab(kind === "SELL")}
          onClick={() => setKind("SELL")}
          disabled={sharesYes < 0.001 && sharesNo < 0.001}
        >
          Sell
        </button>
      </div>

      <div className="flex gap-2">
        {(["YES", "NO"] as const).map((s) => (
          <button
            key={s}
            onClick={() => setSide(s)}
            className={`flex-1 rounded-lg border-2 px-3 py-2 font-bold transition ${
              side === s
                ? s === "YES"
                  ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                  : "border-rose-500 bg-rose-50 text-rose-700"
                : "border-stone-200 text-stone-400 hover:border-stone-300"
            }`}
          >
            {s}
            {kind === "SELL" && (
              <span className="block text-xs font-normal">
                {(s === "YES" ? sharesYes : sharesNo).toFixed(1)} held
              </span>
            )}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-2">
        <input
          type="number"
          inputMode="decimal"
          min="0"
          step="any"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder={kind === "BUY" ? "Bucks to spend" : "Shares to sell"}
          className="w-full rounded-lg border border-stone-300 px-3 py-2 tabular-nums"
        />
        {kind === "BUY" ? (
          QUICK_BUYS.map((q) => (
            <button
              key={q}
              onClick={() => setAmount(String(q))}
              className="rounded-lg bg-stone-100 px-2.5 py-2 text-sm font-medium text-stone-600 hover:bg-stone-200"
            >
              {q}
            </button>
          ))
        ) : (
          <button
            onClick={() => setAmount(String(held))}
            className="rounded-lg bg-stone-100 px-2.5 py-2 text-sm font-medium text-stone-600 hover:bg-stone-200"
          >
            Max
          </button>
        )}
      </div>

      {preview && <p className="text-sm text-stone-500">{preview}</p>}
      {error && <p className="text-sm text-rose-600">{error}</p>}

      <button
        onClick={submit}
        disabled={pending || !Number.isFinite(amt) || amt <= 0}
        className={`w-full rounded-xl px-4 py-3 font-semibold text-white shadow transition disabled:opacity-40 ${
          side === "YES"
            ? "bg-emerald-600 hover:bg-emerald-500"
            : "bg-rose-600 hover:bg-rose-500"
        }`}
      >
        {pending
          ? "…"
          : `${kind === "BUY" ? "Buy" : "Sell"} ${side}`}
      </button>

      <p className="text-center text-xs text-stone-400">
        Balance: {(balanceCents / 100).toLocaleString("en-US", { maximumFractionDigits: 2 })} bucks
      </p>
    </div>
  );
}
