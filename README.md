# Discord Replica

Analyse the UI carefully and Clone the exact discord UI with each and everything exact same
typography, colors, fonts, Sizing, icons and more

The UI should be functional with mock data (chats , servers, messages, users)

Font = gg sans

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/28d0a517-a5f3-4d9d-8982-4ed781a70a94).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

### Production app (Next.js + Supabase) — Phases 0–15

```sh
cd apps/web
cp .env.example .env.local   # fill Supabase keys from dashboard
npm i
npm run dev                  # http://localhost:3001
```

**Phase status:** 0–15 shipped on the current Supabase project (`zvwvjvsedracyxzbqcnd`) — core product plus backlog MVPs (transfer/timeouts, group DMs, threads, emoji/webhooks, LiveKit voice, AutoMod, bots, free Nitro, widgets).

Docs: [`docs/IMPLEMENTATION.md`](docs/IMPLEMENTATION.md), [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md). App README (env, auth redirects, Vercel): [`apps/web/README.md`](apps/web/README.md).

### Prototype (TanStack Start, mock data)

In-memory UI only — messages disappear on refresh.

```sh
npm i
npm run dev:prototype   # http://localhost:8080
```

Live messaging (Phase 3+) is in **`apps/web`** on **http://localhost:3001**. From the repo root, `npm run dev` starts that app.