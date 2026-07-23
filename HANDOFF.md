# HANDOFF — read this first

You (Claude, or any engineer) are picking up **Sparcket** mid-project. This
file is the complete state transfer: what it is, every decision already made
(don't relitigate them), what's verified working, and exactly what remains.

**Repo:** github.com/gloriayma/sparcket (public) · **User:** Gloria
(gloriayma on GitHub, gloria.ma@arcinstitute.org)

---

## 1. What this is

A play-money prediction market ("a Kalshi for camp") for **~50 camp
participants** who will create markets and trade over the course of a summer
camp. Kalshi's look and feel, **Manifold's engine**: binary Yes/No event
markets priced by an **LMSR automated market maker** — chosen over an order
book because 50 casual traders can't sustain book liquidity; the AMM always
quotes a live price.

## 2. Decisions already made — all explicitly user-confirmed

| Decision | Choice | Notes |
|---|---|---|
| Mechanism | LMSR AMM, binary YES/NO | NOT an order book — user confirmed twice |
| Economy | 1,000 bucks each at signup, **no top-ups** | Bankruptcy is intended drama |
| Market creation | **Anyone** can create | |
| Resolution | **Creator resolves own market** (YES/NO/VOID) | User chose this over admin-resolution knowing the conflict-of-interest tradeoff. Admins (env `ADMIN_DISCORD_IDS`) can also resolve as a dispute safety valve. |
| Liquidity `b` | Creator picks per market: 50 🌊 / 100 ⚖️ / 200 🏔️ | Immutable after creation; presets only, no free input |
| Auth | **Discord OAuth** (optional guild lock) | User rejected join-code auth. Dev-mode name login exists when `DISCORD_CLIENT_ID` unset + non-production. |
| Social | Discord **webhook feed** | New markets, trades ≥100 bucks or ≥10-pt moves, resolutions |
| Stack | Next.js 15 + Prisma + **Postgres** | Started SQLite; switched for free Vercel+Neon hosting (user wants $0) |
| Hosting | **Vercel + Neon free tiers** | User explicitly chose over Fly.io. NOT the Arc research cluster (chimera) — user asked, advised against (login node, firewall, NFS). |

## 3. Architecture

Next.js 15 App Router, server components + server actions (no separate API),
Tailwind v4, Prisma, `jose` JWT session cookie (httpOnly, 60d).

```
prisma/schema.prisma        User / Market / Position / Trade — money is INTEGER CENTS
src/lib/lmsr.ts             the whole engine (~60 lines) — see §4
src/lib/actions.ts          server actions: createMarket, trade, resolveMarket, logout
src/lib/session.ts          JWT cookie create/verify (SESSION_SECRET; dev fallback non-prod)
src/lib/discord.ts          webhook notifications (awaited, 3s timeout, errors swallowed)
src/lib/db.ts, fmt.ts       prisma singleton; bucks/pct formatters + depth labels
src/app/page.tsx            market list (open + resolved)
src/app/market/[id]/        market page + trade-panel.tsx (client, live LMSR preview)
                            + resolve-panel.tsx (creator/admin only)
src/app/create/page.tsx     create form (question, criteria, depth preset, optional closesAt)
src/app/portfolio/page.tsx  cash / positions / net worth, per-position P/L
src/app/leaderboard/page.tsx  net worth = cash + open positions at current prices
src/app/login/page.tsx      Discord button + dev-mode name form
src/app/api/auth/           login (OAuth redirect), callback (token→user→upsert→session), dev
scripts/smoke-seed.mjs      makes test users + prints session cookies (for curl testing)
```

## 4. The market engine (invariants — preserve these)

State per market: `qYes`, `qNo` (shares sold), depth `b`.

```
price(YES) = sigmoid((qYes − qNo)/b)                   — always in (0,1)
C(q)       = b·ln(e^(qYes/b) + e^(qNo/b))              — via log-sum-exp, never overflows
trade cost = C(after) − C(before)
buy inverse (shares for spend m): a' = c + x + log1p(−e^(−x)),  x = LSE + m/b − c
max house loss per market = b·ln2  (~69 bucks at b=100)
```

Invariants the code maintains — keep them if you touch anything:
- **All money is integer cents.** Shares/q are floats. Rounding always favors
  the house: buys pay exact cents by construction; sell proceeds and payouts
  are `floor`ed.
- **Every trade/resolution is one Prisma transaction at Serializable
  isolation with retry on P2034** (see `serializableTx` in actions.ts).
  This replaced SQLite file-locking when we moved to Postgres. Don't demote it.
- Balance checked inside the transaction; can't go negative. Sell clamps to
  held shares (1e-6 dust tolerance so "sell all" works).
- VOID refunds `max(0, netSpentCents)` per position (tracked on Position).
- Webhook sends happen **after** commit and are **awaited** (serverless
  freezes detached promises) with a 3s abort so Discord can't block trades.

Verified numbers (useful for sanity checks): fresh market + 10-buck YES buy
at b=100 → 54.8%, at b=50 → 59.1%; cost to push 50%→90% at b=100 ≈ 161;
resolving after a giant one-sided buy loses the house exactly b·ln2.

## 5. Status — what's done and verified

- ✅ Full build passes (`npm run build`, Next 15.5 / Node 20).
- ✅ LMSR verified numerically against hand-computed values (incl. overflow
  stress: 50k-buck spend at b=50 stays finite).
- ✅ E2E smoke-tested over real HTTP on the SQLite version (prod server +
  session cookies + invoking the actual server actions): create → trade both
  sides (DB matched LMSR predictions to 3 decimals) → sell → resolve YES →
  payouts correct; rejections verified: non-creator resolve, overspend,
  trading a resolved market. Money conservation held within the subsidy cap.
- ✅ Repo history: SQLite version = commit `f256e6e`; Postgres switch =
  `6b720e4` (schema provider, serializableTx, awaited webhooks, docs).
- ⬜ The Postgres version has NOT been smoke-tested against a live Postgres
  (only built). Worth re-running a quick trade test once Neon exists.
- ⬜ **Not deployed.** No Neon DB yet (user was mid-signup — told them to
  leave "Neon Auth" toggle OFF; we have our own auth). No Vercel project
  yet. No Discord OAuth app yet.

## 6. Remaining work — the deploy checklist

1. Neon: create project → copy **direct** (non-pooled) connection string.
2. Locally: `.env` with `DATABASE_URL=<neon>` → `npx prisma db push`
   (creates tables). Quick manual test: `npm run dev`, dev-login, create a
   market, trade, resolve.
3. Vercel: import `gloriayma/sparcket` → env vars `DATABASE_URL`,
   `SESSION_SECRET` (openssl rand -hex 32), then after first deploy set
   `APP_URL=https://<app>.vercel.app` and redeploy.
4. Discord (README "Discord setup" has click-paths): OAuth app → client
   id/secret + redirect `{APP_URL}/api/auth/callback`; optional
   `DISCORD_GUILD_ID` (lock signups to camp server), `DISCORD_WEBHOOK_URL`
   (feed channel), `ADMIN_DISCORD_IDS` (Gloria at minimum).
5. Sanity-check in prod: sign in with Discord, market, trade, feed post,
   resolve, leaderboard.

Post-MVP ideas discussed but deliberately cut: price-history chart (Trade
rows already store priceAfter — data is there), categorical markets,
comments, real-time updates (currently refresh/revalidate).

## 7. Environment gotchas

- **This repo has a hook blocking file edits on the `main` checkout** —
  create a worktree: `git worktree add .claude/worktrees/<task> -b
  worktree-<task> origin/main`, edit there, merge to main, push, remove.
- Git identity is repo-local (`gloriayma` / gloria.ma@arcinstitute.org);
  machines may lack a global git identity. `gh` was authenticated as
  `gloriayma` on the original box.
- The user's research cluster (`chimera`) has no npm and shouldn't run this.
  The original dev box (GPUCACE) has node/npm at `/usr/bin`. If npm is
  "not found", suspect a conda env clobbering PATH.
- Local dev now requires a Postgres URL (SQLite is gone). Free Neon project
  or `docker run -e POSTGRES_PASSWORD=pw -p 5432:5432 postgres`.
- `.env` is gitignored; no secrets are in the repo. The repo is PUBLIC —
  user knows and hasn't opted to flip it.

## 8. Working with this user

Gloria pushes hard on simplicity — justify complexity or cut it. Decisions,
once made (§2), are settled; she moves fast and course-corrects mid-stream.
Explanations with concrete numbers landed well (e.g. "10 bucks moves the
price to 54.8% at b=100"). She's at Arc Institute (bio/ML context) but chose
TypeScript here.
