"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { resolveMarket } from "@/lib/actions";

const LABELS = {
  YES: "Resolves YES — YES shares pay 1 buck each.",
  NO: "Resolves NO — NO shares pay 1 buck each.",
  VOID: "Void — everyone's net spend is refunded.",
} as const;

export default function ResolvePanel({ marketId }: { marketId: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function resolve(outcome: "YES" | "NO" | "VOID") {
    if (!window.confirm(`${LABELS[outcome]}\n\nThis cannot be undone. Sure?`))
      return;
    setError(null);
    startTransition(async () => {
      const res = await resolveMarket(marketId, outcome);
      if (!res.ok) setError(res.error);
      else router.refresh();
    });
  }

  return (
    <div className="space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-4">
      <p className="text-sm font-semibold text-amber-800">
        You created this market — resolve it when the outcome is known.
      </p>
      <div className="flex gap-2">
        <button
          onClick={() => resolve("YES")}
          disabled={pending}
          className="flex-1 rounded-lg bg-emerald-600 px-3 py-2 font-semibold text-white hover:bg-emerald-500 disabled:opacity-40"
        >
          YES
        </button>
        <button
          onClick={() => resolve("NO")}
          disabled={pending}
          className="flex-1 rounded-lg bg-rose-600 px-3 py-2 font-semibold text-white hover:bg-rose-500 disabled:opacity-40"
        >
          NO
        </button>
        <button
          onClick={() => resolve("VOID")}
          disabled={pending}
          className="rounded-lg bg-stone-400 px-3 py-2 font-semibold text-white hover:bg-stone-300 disabled:opacity-40"
        >
          Void
        </button>
      </div>
      {error && <p className="text-sm text-rose-600">{error}</p>}
    </div>
  );
}
