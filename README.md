# 🏕️ Sparcket

Play-money prediction markets for camp. Kalshi's look, Manifold's engine:
binary Yes/No markets priced by an LMSR automated market maker, so there's
always a live price even with 50 casual traders.

- Everyone signs in with Discord and gets **1,000 camp-bucks** — no refills.
- **Anyone creates markets** (with written resolution criteria) and the
  **creator resolves** them: YES, NO, or VOID (refunds net spend).
- Creator picks market depth: 🌊 b=50 (swingy) / ⚖️ b=100 / 🏔️ b=200 (sticky).
  Max house subsidy per market = `b·ln2` (~69 bucks at b=100).
- A Discord webhook posts new markets, big trades (≥100 bucks or ≥10-point
  moves), and resolutions to your camp channel.
- Money is integer cents in Postgres; every trade runs in a Serializable
  transaction — balances can't go negative or corrupt, even under
  concurrent trades.

## Run it locally

Needs a Postgres URL — grab a free one at [neon.tech](https://neon.tech)
(or `docker run -e POSTGRES_PASSWORD=pw -p 5432:5432 postgres`).

```bash
npm install
cp .env.example .env       # paste your DATABASE_URL
npx prisma db push         # creates the tables
npm run dev                # http://localhost:3000
```

With no Discord credentials set, the login page offers a **dev-mode name
login** so you can try it immediately (disabled in production).

## Discord setup (~10 minutes)

1. **OAuth app** — [discord.com/developers/applications](https://discord.com/developers/applications)
   → New Application → OAuth2 → copy **Client ID** and **Client Secret** into
   `.env`, and add redirect URL `{APP_URL}/api/auth/callback`.
2. **Lock to your server (optional)** — enable Developer Mode in Discord,
   right-click your server → Copy Server ID → `DISCORD_GUILD_ID`.
3. **Market feed (optional)** — in your channel: Settings → Integrations →
   Webhooks → New Webhook → copy URL into `DISCORD_WEBHOOK_URL`.
4. **Admins (optional)** — right-click users → Copy User ID →
   `ADMIN_DISCORD_IDS=id1,id2`. Admins can resolve anyone's market (safety
   valve for disputes or absent creators).

## Deploy (Vercel + Neon, free)

1. **Neon** — [neon.tech](https://neon.tech) → create project → copy the
   connection string. Run `npx prisma db push` once locally against it to
   create the tables.
2. **Vercel** — [vercel.com/new](https://vercel.com/new) → import the
   `gloriayma/sparcket` GitHub repo (framework auto-detects Next.js).
3. **Env vars** (Vercel → Project → Settings → Environment Variables):
   `DATABASE_URL` (Neon string), `SESSION_SECRET` (`openssl rand -hex 32`),
   `APP_URL` (your `https://….vercel.app` URL — add it after the first
   deploy, then redeploy), plus the `DISCORD_*` vars below.
4. Point your Discord OAuth app's redirect URL at
   `https://….vercel.app/api/auth/callback`.

Pushes to `main` auto-deploy. Neon keeps ~7 days of point-in-time restore
on the free tier — that's your ledger backup.

## How the market maker works

State per market: `qYes`, `qNo` (shares sold) and depth `b`.

```
price(YES) = sigmoid((qYes − qNo) / b)          — always in (0,1)
C(q)       = b · ln(e^(qYes/b) + e^(qNo/b))     — cost function
trade cost = C(after) − C(before)
```

Shares pay 1 buck if their side wins. Buying pushes the price toward your
side; `b` controls how far each buck moves it. See `src/lib/lmsr.ts` — the
whole engine is ~60 lines.

## House rules worth announcing at camp

- Write resolution criteria you'd be comfortable being held to — the app
  shows them verbatim, and you resolve your own market in public.
- Every resolution is visible on the market page with the resolver's name.
- Going broke is real (no refills). Blowing 391 bucks to push a b=100
  market to 99% is a choice you get to explain at dinner.
