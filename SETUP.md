# Setup Guide

Get **Discord Replica** running locally with your own Supabase project.

The production app lives in [`apps/web`](apps/web) (Next.js 15 + Supabase).  
The repo root also has a legacy **mock UI prototype** (TanStack Start) — optional.

---

## Prerequisites

| Tool | Notes |
|------|--------|
| **Node.js 20+** | [nvm](https://github.com/nvm-sh/nvm) recommended |
| **npm** | Comes with Node |
| **Supabase account** | Free tier works — [supabase.com](https://supabase.com) |
| **Supabase CLI** (optional) | For applying migrations locally — [docs](https://supabase.com/docs/guides/cli) |
| **LiveKit** (optional) | Only needed for voice/video |
| **Giphy API key** (optional) | Only needed for GIF picker |

---

## 1. Clone and install

```bash
git clone https://github.com/YOUR_USER/discord-replica.git
cd discord-replica

# Production app
cd apps/web
npm install
```

From the **repo root**, `npm run dev` also starts `apps/web`.

---

## 2. Create a Supabase project

1. Open [Supabase Dashboard](https://supabase.com/dashboard) → **New project**.
2. Note your **Project URL** and API keys under **Project Settings → API**:
   - Project URL → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon` / publishable key → `NEXT_PUBLIC_SUPABASE_ANON_KEY` (or `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`)
   - `service_role` / secret key → `SUPABASE_SERVICE_ROLE_KEY` (**server only — never commit or expose to the browser**)

---

## 3. Environment variables

```bash
cd apps/web
cp .env.example .env.local
```

Edit `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_or_publishable_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

# Optional — voice (LiveKit Cloud or self-hosted)
LIVEKIT_URL=
LIVEKIT_API_KEY=
LIVEKIT_API_SECRET=
NEXT_PUBLIC_LIVEKIT_URL=

# Optional — GIF search (server-only)
GIPHY_API_KEY=
```

| Variable | Required | Purpose |
|----------|----------|---------|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` or `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Yes | Browser / SSR client |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes for seed / admin | Server-only admin client |
| `LIVEKIT_*` / `NEXT_PUBLIC_LIVEKIT_URL` | No | Voice channels |
| `GIPHY_API_KEY` | No | GIF picker |

---

## 4. Apply database migrations

SQL migrations are in [`supabase/migrations/`](supabase/migrations/). Apply them to **your** project in chronological order (filename timestamp order).

### Option A — Supabase CLI (recommended)

```bash
# from repo root
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push
```

If you prefer a local stack:

```bash
npx supabase start
npx supabase db reset   # applies all migrations + optional seed SQL
```

Then point `.env.local` at the local URL/keys from `npx supabase status`.

### Option B — Dashboard SQL editor

Open **SQL Editor** in the Supabase dashboard and run each file in [`supabase/migrations/`](supabase/migrations/) in order (oldest → newest).

### After schema changes

Regenerate TypeScript types into `apps/web/types/database.ts` (Supabase CLI `gen types` or dashboard typegen) so the app stays in sync.

---

## 5. Auth URL configuration

In Supabase Dashboard → **Authentication → URL Configuration**:

**Site URL** (local):

```text
http://localhost:3001
```

**Redirect URLs** (add all that apply):

```text
http://localhost:3001/**
http://localhost:3001/auth/callback
https://YOUR_PRODUCTION_DOMAIN/**
https://YOUR_PRODUCTION_DOMAIN/auth/callback
```

Enable **Email** provider (and confirm whether “Confirm email” is on — for local demos many people disable confirmation).

---

## 6. Storage buckets

Migrations under Phase 5 create public buckets (avatars, banners, server icons, etc.) and RLS.  
If uploads fail after a fresh project:

1. Confirm buckets exist under **Storage**.
2. Confirm policies allow authenticated users to upload to their own paths.
3. Confirm `NEXT_PUBLIC_SUPABASE_URL` matches the project that owns those buckets.

---

## 7. Seed demo data (optional)

Creates demo users, servers, channels, messages, friendships, DMs, and more.

```bash
# from repo root
npm run seed

# or
npm run seed --prefix apps/web
```

Requires `NEXT_PUBLIC_SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` in `apps/web/.env.local`.

**Password for every seeded account:** `12345678`

| Email | Who |
|-------|-----|
| `alex_rivera@seed.discord-replica.local` | Alex Rivera (owns Neon Arcade) |
| `jordan_lee@seed.discord-replica.local` | Jordan Lee (mod) |
| `sam_chen@seed.discord-replica.local` | Sam Chen (Nitro) |
| `casey_nguyen@seed.discord-replica.local` | Casey Nguyen (Design Collective) |

Invite codes: `neon2026`, `designlab`, `midnight`  

Re-running the seed **wipes and recreates** fixed seed UUIDs.

---

## 8. Run the app

```bash
cd apps/web
npm run dev
```

Open **http://localhost:3001**

Or from the repo root:

```bash
npm run dev
```

### Useful scripts

| Command | Where | What |
|---------|--------|------|
| `npm run dev` | root or `apps/web` | Next.js on `:3001` |
| `npm run build` | `apps/web` | Production build |
| `npm run typecheck` | `apps/web` | TypeScript check |
| `npm run seed` | root | Seed Supabase |
| `npm run dev:prototype` | root | Legacy mock UI on `:8080` |

---

## 9. Optional: LiveKit voice

1. Create a project at [LiveKit Cloud](https://cloud.livekit.io/) (or self-host).
2. Set `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`, and `NEXT_PUBLIC_LIVEKIT_URL` in `.env.local`.
3. Restart `npm run dev`, join a voice channel in the app.

Without these vars, text chat and the rest of the app still work; voice token minting will fail.

---

## 10. Deploy (Vercel)

1. Create a Vercel project pointing at this repo (root directory: **`apps/web`**).
2. Set the same env vars as `.env.example` in the Vercel project settings.
3. Add your production URL to Supabase Auth redirect allow-list.
4. Deploy.

```bash
cd apps/web
npx vercel --prod
```

Smoke test after deploy: register → create server → invite → send a message.

---

## Project layout (quick map)

```text
discord-replica/
├── apps/web/                 # Production Next.js app
│   ├── app/                  # App Router (pages + API)
│   ├── components/discord/   # Discord UI
│   ├── features/             # Domain hooks / logic
│   ├── scripts/              # Seed script
│   └── .env.example
├── supabase/migrations/      # Postgres schema + RLS
├── docs/                     # Architecture, API, DB notes
├── SETUP.md                  # This file
└── README.md
```

More detail: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md), [`docs/DATABASE.md`](docs/DATABASE.md), [`docs/API.md`](docs/API.md), [`apps/web/README.md`](apps/web/README.md).

---

## Troubleshooting

| Problem | What to check |
|---------|----------------|
| Blank / redirect loop on login | Auth Site URL + Redirect URLs; email confirmation settings |
| `Unauthorized` / empty servers | Migrations applied? Correct project URL/keys in `.env.local`? |
| Seed fails | `SUPABASE_SERVICE_ROLE_KEY` set? Migrations applied first? |
| Avatar/banner upload fails | Storage buckets + policies from Phase 5 migrations |
| Voice won’t connect | LiveKit env vars + `NEXT_PUBLIC_LIVEKIT_URL` |
| Types don’t match DB | Regenerate `apps/web/types/database.ts` after migrations |

---

## Security notes for contributors

- Never commit `.env.local` or service-role keys.
- Prefer the **anon/publishable** key in the browser; use **service role** only in server scripts and carefully scoped admin routes.
- RLS policies in migrations are the real permission boundary — don’t bypass them for user-facing features.
