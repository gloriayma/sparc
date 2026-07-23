import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/session";
import { createMarket } from "@/lib/actions";

const ERRORS: Record<string, string> = {
  question: "Question must be 5–200 characters.",
  criteria: "Resolution criteria must be 5–2000 characters.",
  b: "Pick a market depth.",
  closesAt: "Invalid close time.",
};

const DEPTHS = [
  {
    b: 50,
    name: "🌊 Casual",
    desc: "Swingy — small bets move the price a lot. Silly questions.",
  },
  {
    b: 100,
    name: "⚖️ Standard",
    desc: "A typical bet moves it a few points. Most markets.",
  },
  {
    b: 200,
    name: "🏔️ Deep",
    desc: "Sticky — takes real money to move. Big contested questions.",
  },
];

export default async function CreatePage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const { error } = await searchParams;

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div>
        <h1 className="text-xl font-bold">Create a market</h1>
        <p className="text-sm text-stone-500">
          You resolve your own market when the answer is known — so write
          criteria clear enough that nobody can argue with you.
        </p>
      </div>

      {error && (
        <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">
          {ERRORS[error] ?? "Something went wrong."}
        </p>
      )}

      <form action={createMarket} className="space-y-5">
        <label className="block space-y-1">
          <span className="text-sm font-semibold">Question</span>
          <input
            name="question"
            required
            minLength={5}
            maxLength={200}
            placeholder="Will it rain during the Friday campfire?"
            className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2"
          />
          <span className="text-xs text-stone-500">
            Phrase it so it's clearly Yes or No.
          </span>
        </label>

        <label className="block space-y-1">
          <span className="text-sm font-semibold">Resolution criteria</span>
          <textarea
            name="criteria"
            required
            minLength={5}
            maxLength={2000}
            rows={3}
            placeholder="Resolves YES if any rain falls at the main lodge between 7pm and 10pm Friday, as judged by whoever is standing there."
            className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2"
          />
          <span className="text-xs text-stone-500">
            Exactly how you'll decide. Vague criteria cause arguments.
          </span>
        </label>

        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold">Market depth</legend>
          {DEPTHS.map((d) => (
            <label
              key={d.b}
              className="flex cursor-pointer items-start gap-3 rounded-lg border border-stone-300 bg-white p-3 has-[:checked]:border-indigo-500 has-[:checked]:ring-1 has-[:checked]:ring-indigo-500"
            >
              <input
                type="radio"
                name="b"
                value={d.b}
                defaultChecked={d.b === 100}
                className="mt-1"
              />
              <span>
                <span className="font-medium">{d.name}</span>
                <span className="block text-xs text-stone-500">{d.desc}</span>
              </span>
            </label>
          ))}
        </fieldset>

        <label className="block space-y-1">
          <span className="text-sm font-semibold">
            Trading closes <span className="font-normal text-stone-400">(optional)</span>
          </span>
          <input
            type="datetime-local"
            name="closesAt"
            className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2"
          />
          <span className="text-xs text-stone-500">
            Stop trading before the outcome becomes obvious to everyone.
          </span>
        </label>

        <button className="w-full rounded-xl bg-indigo-600 px-4 py-3 font-semibold text-white shadow hover:bg-indigo-500">
          Create market
        </button>
      </form>
    </div>
  );
}
