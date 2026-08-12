# Discord Replica

Open-source Discord-style chat app: servers, channels, DMs, realtime messaging, roles, voice (LiveKit), profiles, and more.

**Stack:** Next.js 15 · TypeScript · Supabase (Auth, Postgres, Storage, Realtime) · LiveKit · Tailwind

> **Setup:** see **[SETUP.md](SETUP.md)** for clone → Supabase → migrations → seed → run.

---

## Quick start

```bash
git clone https://github.com/YOUR_USER/discord-replica.git
cd discord-replica/apps/web
cp .env.example .env.local   # add your Supabase keys
npm install
# apply supabase/migrations to your project (see SETUP.md)
npm run dev                  # http://localhost:3001
```

Optional demo data (after migrations + service role key):

```bash
npm run seed                 # from repo root
# password for all seed users: 12345678
```

---

## What’s included

- Guilds (servers), text/voice channels, invites, roles & permissions
- Realtime messages, reactions, pins, typing indicators
- DMs & group DMs, friends, presence
- User settings & profile editing (avatar, banner, cosmetics, widgets)
- Discover, moderation tools, AutoMod hooks, webhooks (MVP)
- Voice via LiveKit (optional env)

Legacy **mock UI prototype** (in-memory only): `npm run dev:prototype` → http://localhost:8080

---

## Docs

| Doc | Contents |
|-----|----------|
| [SETUP.md](SETUP.md) | Full local / deploy setup |
| [apps/web/README.md](apps/web/README.md) | App-specific notes, seed accounts, Vercel |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | System design |
| [docs/DATABASE.md](docs/DATABASE.md) | Schema notes |
| [docs/API.md](docs/API.md) | HTTP API map |
| [docs/IMPLEMENTATION.md](docs/IMPLEMENTATION.md) | Phase / feature status |

---

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Production app (`apps/web`) on port **3001** |
| `npm run build` | Build `apps/web` |
| `npm run seed` | Seed Supabase with demo users/servers |
| `npm run typecheck` | TypeScript check for `apps/web` |
| `npm run dev:prototype` | Legacy TanStack mock UI on **8080** |

---

## Contributing

1. Fork and create a branch.
2. Follow [SETUP.md](SETUP.md) with **your own** Supabase project (don’t point PRs at shared prod keys).
3. Keep changes focused; match existing UI patterns in `apps/web/components/discord`.
4. Run `npm run typecheck` (and lint) before opening a PR.

---

## License

Add a `LICENSE` file if you haven’t already (e.g. MIT) before publishing the repo as open source.

This project was originally prototyped with [Lovable](https://lovable.dev); the production app is the Next.js + Supabase codebase under `apps/web`.
