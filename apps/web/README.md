# Discord Replica (production app)

Next.js 15 App Router + Supabase. Prototype (TanStack Start / mock UI) remains at the repo root (`npm run dev:prototype`).

**Phase status:** 0–15 complete (core product + remaining backlog MVPs: transfer/timeouts, group DMs, threads, emoji/webhooks, LiveKit voice, AutoMod, bots/slash, free Nitro, profile widgets). See [`docs/IMPLEMENTATION.md`](../../docs/IMPLEMENTATION.md).

## Setup

Full open-source setup (own Supabase project, migrations, seed, deploy): **[SETUP.md](../../SETUP.md)**.

1. Copy env and fill keys from **your** Supabase project → **Settings → API**:

```bash
cp .env.example .env.local
```

| Variable | Required | Notes |
|----------|----------|--------|
| `NEXT_PUBLIC_SUPABASE_URL` | yes | Project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` or `NEXT_PUBLIC_SUPABASE_ANON_KEY` | yes | Browser / SSR client |
| `SUPABASE_SERVICE_ROLE_KEY` | yes for admin/seed | Server-only; never expose to the client |

2. Install & run:

```bash
npm install
npm run dev
```

App: **http://localhost:3001**

## Seed data (realistic Discord demo)

Creates 16 users, 4 servers (channels/roles/messages), friendships, DMs, reactions, invites, widgets, and more.

```bash
# from repo root
npm run seed
# or
npm run seed --prefix apps/web
```

**Password for every seeded account:** `12345678`

Example logins:

| Email | Display |
|-------|---------|
| `alex_rivera@seed.discord-replica.local` | Alex Rivera (owns Neon Arcade) |
| `jordan_lee@seed.discord-replica.local` | Jordan Lee (mod) |
| `sam_chen@seed.discord-replica.local` | Sam Chen (Nitro) |
| `casey_nguyen@seed.discord-replica.local` | Casey Nguyen (Design Collective) |

Invite codes: `neon2026`, `designlab`, `midnight`  
Discoverable servers: Neon Arcade, Design Collective, Midnight Lounge

Re-running `npm run seed` wipes prior seed users/servers (fixed UUIDs) and recreates them.

## Auth redirect URLs (Supabase Dashboard → Authentication → URL Configuration)

Add these **Redirect URLs** (and Site URL as appropriate):

- `http://localhost:3001/**`
- `http://localhost:3001/auth/callback` (if using OAuth callback route)
- Production host once deployed, e.g. `https://YOUR_DOMAIN/**`

## Migrations

SQL lives in [`supabase/migrations/`](../../supabase/migrations/). Apply via Supabase MCP `apply_migration` (this repo’s workflow) or CLI against the linked project. After schema changes, regenerate types into `types/database.ts`.

## Vercel deploy

This app is **not linked** to a Vercel project in the local workspace (`apps/web/.vercel` missing; CLI token unset). To ship:

1. From `apps/web`: `npx vercel link` (or connect the GitHub repo in the Vercel dashboard).
2. Set production env vars to match `.env.example` (same three Supabase keys).
3. Add the production URL to Supabase Auth redirect allow-list.
4. Deploy: `npx vercel --prod` or push to the connected branch.
5. Smoke: register → create server → invite → send a live message.

Until Vercel is linked, verify against **hosted Supabase + local/preview** (`npm run dev` on `:3001`).

## Key Phase 6 surfaces

| Feature | Where |
|---------|--------|
| Roles / assign / overwrites | Server Settings |
| Kick / ban / audit | Server Settings → Moderation / Audit Log |
| Composer gate + typing | Guild channel chat |
| Search | Search popout + Quick Switcher |
| Inbox mentions | Inbox popout |
| Discover | Discover page (`is_discoverable`; join still via invite) |

Typing uses Realtime Broadcast channel `typing:{channelId}` (no table).
