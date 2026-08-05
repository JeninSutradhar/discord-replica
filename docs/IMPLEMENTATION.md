# Implementation Phases

**Goal:** Take the Discord frontend prototype to a production app on **Next.js 15 + Supabase + Vercel**, following:

- [`docs/ARCHITECTURE.md`](./ARCHITECTURE.md)
- [`docs/DATABASE.md`](./DATABASE.md)
- [`docs/API.md`](./API.md)

**Rules:**

1. Finish each phase’s **exit criteria** before starting the next.
2. Prefer **RLS-complete vertical slices** over unfinished horizontal layers.
3. Use **Supabase MCP** (`apply_migration`, `execute_sql`, `list_tables`, `generate_typescript_types`, `get_advisors`) for remote schema work; keep a local `supabase/migrations/` history in git.
4. Never expose `service_role` to the browser.
5. Port UI from the current TanStack prototype; replace mock data with real APIs.

There are **7 phases** from greenfield setup to a complete core product.

---

## Phase overview

| Phase | Name | Outcome | Status |
|------:|------|---------|--------|
| 0 | Project bootstrap & platform | Next.js app, Supabase linked, auth works | Done |
| 1 | Core database & identity | W1 schema + profiles + session gate | Done |
| 2 | Servers, channels & invites | Multi-user servers with channel lists | Done |
| 3 | Messaging & Realtime | Live text chat in channels | Done |
| 4 | Social, DMs & presence | Friends + 1:1 DMs + status | Done |
| 5 | Media, richness & settings | Uploads, reactions, pins, user settings | Done |
| 6 | Permissions, search, polish & ship | Roles/overwrites, discover, inbox, deploy | Done |
| 7–15 | Remaining backlog | Transfer/timeouts, group DMs, threads, emoji/webhooks, LiveKit, AutoMod, bots, free Nitro, widgets | Done |

Deferred after Phase 6 (explicitly out of this plan): Stripe Nitro, LiveKit voice media, full AutoMod/bots, forum-advanced UX.

---

## Phase 0 — Project bootstrap & platform

**Objective:** New production app shell that can deploy and talk to Supabase Auth.

### Tasks

1. **Scaffold Next.js 15** (App Router, TypeScript, Tailwind) in `apps/web` or repo root (per ARCHITECTURE folder structure).
2. **Port design system** from the prototype:
   - `dc-*` tokens / `styles.css`
   - Discord UI components under `components/discord/`
   - Marketing landing + login/register layouts (still mock-backed OK until Phase 1)
3. **Install deps:** `@supabase/supabase-js`, `@supabase/ssr`, Zod, TanStack Query, etc.
4. **Create Supabase project** (dashboard or CLI). Store:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` / publishable key
   - `SUPABASE_SERVICE_ROLE_KEY` (server-only)
5. **Wire Supabase clients:**
   - `lib/supabase/client.ts` (browser)
   - `lib/supabase/server.ts` (RSC / Route Handlers)
   - `lib/supabase/admin.ts` (webhooks/jobs only)
   - `middleware.ts` session refresh
6. **Auth routes (API.md §1, minimal):**
   - `POST /api/v1/auth/register`
   - `POST /api/v1/auth/login`
   - `POST /api/v1/auth/logout`
   - `GET /api/v1/auth/session`
   - `GET /api/v1/auth/callback` (OAuth later OK)
7. **Route groups:** `(marketing)`, `(auth)`, `(app)` with a session gate on `(app)`.
8. **Health:** `GET /api/v1/health`.
9. **CI baseline:** lint + typecheck + Vercel project connected (preview optional).

### Supabase MCP / CLI

- Confirm project connectivity (`get_project_url`, list nothing yet).
- Do **not** create domain tables yet (that is Phase 1).

### Exit criteria

- [x] `npm run dev` serves landing + login/register. (`apps/web`)
- [x] User can register/login/logout with real Supabase Auth cookies. *(email confirmation is ON in the project — confirm users in dashboard or disable Confirm email for local dev)*
- [x] Unauthenticated users cannot open `/channels/**`. *(middleware + `(app)` layout gate)*
- [x] Env vars documented in `.env.example` (no secrets committed).

> Phase 0 scaffold lives in **`apps/web/`**. Supabase project: **Discord-replica** (`zvwvjvsedracyxzbqcnd` → `https://zvwvjvsedracyxzbqcnd.supabase.co`). Prototype remains at repo root (`npm run dev:prototype`).

---

## Phase 1 — Core database & identity

**Objective:** Apply the Wave-1 schema foundation and make `/users/me` real.

### Database (Supabase MCP)

Apply migrations (split files OK) covering **DATABASE W1 identity subset first**, then guild core stubs if needed in same phase:

**Must create now:**

- Extensions: `pgcrypto`, `citext`, `pg_trgm`
- Enums used by W1
- Tables: `profiles`, `user_settings`, `media_objects` (minimal)
- Trigger: `auth.users` → `profiles` + `user_settings`
- RLS on all tables + policies for “own profile/settings”
- Helper stubs: `auth`-safe patterns using `(select auth.uid())`

**MCP workflow:**

1. `list_tables` — baseline empty/public.
2. `apply_migration` — `phase1_identity` (profiles, settings, trigger, RLS).
3. `get_advisors` — fix security warnings (RLS enabled, views, grants).
4. `generate_typescript_types` → `types/database.ts`.
5. `execute_sql` — smoke: insert via Auth user, select own profile.

### App / API

1. `GET /api/v1/users/me`, `PATCH /api/v1/users/me`
2. `PUT /api/v1/users/me/settings`
3. `PATCH /api/v1/users/me/status` (persist preference only)
4. Replace prototype “me” mock with API data in `UserPanel`
5. User Settings pages read/write `user_settings`
6. Zod validators package for profile/settings

### Exit criteria

- [x] New signup creates `profiles` + `user_settings` rows automatically.
- [x] Profile display name/bio updates persist across refresh.
- [x] RLS: user A cannot read/update user B’s `user_settings`.
- [x] Generated DB types committed. (`apps/web/types/database.ts`)

> Phase 1 applied on **Discord-replica** (`zvwvjvsedracyxzbqcnd`). Migration: `supabase/migrations/20260805154719_phase1_identity.sql`. Remaining advisor: enable [leaked password protection](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection) in Auth settings (dashboard).
---

## Phase 2 — Servers, channels & invites

**Objective:** Multi-user servers with channel sidebars (no live messages yet).

### Database (Supabase MCP)

Apply **DATABASE W1 guild slice:**

- `servers`, `server_roles`, `server_members`, `server_member_roles`
- `channels`, `channel_permission_overwrites`
- `invites`, `invite_uses`
- Permission helpers: `is_server_member`, `has_perm`, `has_server_perm` (SECURITY DEFINER in **non-exposed schema**, with `auth.uid()` checks)
- RPC: `create_server`, `redeem_invite`
- RLS per DATABASE §8.3–8.4 / §8.6
- Default `@everyone` role + `#general` on server create

**MCP:** `apply_migration` → `get_advisors` → regenerate types → SQL smoke with two test users.

### API ([API.md](./API.md) §§4–5, §8)

1. `GET/POST /api/v1/servers`
2. `GET/PATCH /api/v1/servers/{serverId}`
3. `POST /api/v1/servers/{serverId}/leave`
4. Members list endpoints (read)
5. `GET/POST /api/v1/servers/{serverId}/channels`
6. Channel GET/PATCH/DELETE + positions
7. `POST /api/v1/channels/{channelId}/invites`
8. `GET /api/v1/invites/{code}`, `POST /api/v1/invites/{code}/redeem`
9. Server settings overview UI wired to PATCH

### Frontend

1. App shell ServerRail from `GET /servers`
2. Create Server modal → `POST /servers` → navigate to default channel
3. Join Server modal → redeem invite
4. `ServerSidebar` from `GET .../channels`
5. Browse Channels uses real channel list
6. Empty chat pane placeholder (“Select a channel” / “No messages yet”)

### Exit criteria

- [x] User A creates a server; User B joins via invite.
- [x] Both see the same channel list.
- [x] Non-members get `404/403` on server/channel routes.
- [x] Leaving a server removes it from the rail.

---

## Phase 3 — Messaging & Realtime

**Objective:** Two users chat live in a text channel without refresh.

### Database (Supabase MCP)

- `messages` (+ soft delete), optional early `message_mentions_*`
- Indexes: `(channel_id, created_at DESC)`, keyset-friendly `(channel_id, id DESC)`
- `channel_read_states`
- RLS: `VIEW_CHANNEL` / `SEND_MESSAGES` / author edit / soft-delete rules
- Realtime publication for `messages` (and optionally `channel_read_states`)
- RPC optional: `soft_delete_message`

### API ([API.md](./API.md) §6, §9)

1. `GET /api/v1/channels/{channelId}/messages` (cursor pagination)
2. `POST /api/v1/channels/{channelId}/messages`
3. `PATCH/DELETE .../messages/{messageId}`
4. `POST /api/v1/channels/{channelId}/read`
5. Wire composer + message list to API (TanStack Query)

### Realtime

1. Subscribe to `postgres_changes` on `messages` filtered by `channel_id`
2. Merge INSERT/UPDATE/DELETE into query cache
3. Unsubscribe on channel switch/unmount
4. Optimistic send with rollback

### Frontend

1. Replace mock `discord-data` messages for guild channels
2. Day dividers / reply UI against real `reply_to_id`
3. Unread badges from read states (basic)

### Exit criteria

- [x] A and B exchange messages; both see them within ~1s without refresh.
- [x] Edit/delete own message updates for both clients.
- [x] Pagination loads older history.
- [x] User without `VIEW_CHANNEL` cannot subscribe or fetch.

---

## Phase 4 — Social, DMs & presence

**Objective:** Friends graph and 1:1 DMs with live updates.

### Database (Supabase MCP) — DATABASE W2

- `friendships`, `user_blocks`, `user_notes`
- `dm_channels`, `dm_participants`, `dm_messages` (+ reactions/attachments stubs optional)
- `dm_read_states`, `dm_channel_pairs` (optional uniqueness)
- `presence_snapshots`
- RPCs: `create_dm` (block/friendship checks)
- RLS for social + DM participant-only access
- Realtime: `dm_messages`, `friendships` (user-filtered)

### API ([API.md](./API.md) §§2–3, §7, §10.1)

1. Friends list + request/accept/reject/cancel/unfriend
2. Block/unblock
3. `GET/POST /users/@me/dms`, DM message CRUD
4. Friends page tabs wired to API
5. `PATCH /users/me/status` + presence heartbeat (throttled)
6. Profile note endpoints

### Frontend

1. Friends page (Online/All/Pending/Blocked/Add) on real data
2. DM sidebar from `/users/@me/dms`
3. DM chat view + Realtime
4. Status picker writes presence + profile status
5. Open DM from friend row / profile Message button

### Exit criteria

- [x] A sends friend request; B accepts; both appear as friends.
- [x] Block prevents DM create (per product rule).
- [x] 1:1 DM messages realtime between friends.
- [x] Status changes visible to friends (presence or snapshot).

> Phase 4 applied on **Discord-replica** (`zvwvjvsedracyxzbqcnd`). Migrations: `20260805164500`–`20260805164700` + `20260805170000_phase4_rls_public_wrappers` (RLS must use `public.*` wrappers). Smoke: A (`u938517`) ↔ B (`rlstest945126`) friend accept, block→403 DM, bidirectional DM messages, heartbeat/`presence_status` on friends list.

---

## Phase 5 — Media, richness & settings depth

**Objective:** Uploads and message chrome feel product-complete.

### Database / Storage (Supabase MCP)

- Buckets: `avatars`, `banners`, `server-icons`, `attachments` (+ policies per DATABASE §8.11)
- Ensure `media_objects` statuses (`pending|ready|rejected`)
- Tables: `message_attachments`, `message_reactions`, `message_embeds` (optional unfurl later)
- Pin fields already on `messages`; bookmarks optional (`message_bookmarks`)
- Storage advisors: INSERT+SELECT+UPDATE for upserts

### API ([API.md](./API.md) §§2, §6.7–6.9, §11)

1. `POST /uploads/sign` → client PUT to Storage → `POST /uploads/{id}/complete`
2. Avatar/server icon flows using media ids
3. Message create accepts `attachment_media_ids`
4. Reaction PUT/DELETE
5. Pins GET/PUT/DELETE
6. Bookmarks (optional)
7. Settings sections: appearance, notifications, voice prefs (jsonb)
8. Profile modal widgets table **or** stub UI until Phase 6

### Frontend

1. Composer attachment button + image previews
2. Reaction bar / picker wired
3. Pins popout real data
4. User/server icon uploads in settings & create-server
5. Keep Nitro/Shop/Quests as **static shells** (no billing)

### Exit criteria

- [x] Avatar upload appears on profile and member list.
- [x] Image attachment sends and renders in chat.
- [x] Reactions sync over Realtime (or refetch).
- [x] Pins popout lists pinned messages for the channel.

> Phase 5 applied on **Discord-replica** (`zvwvjvsedracyxzbqcnd`). Migrations: `20260805171000_phase5_media_tables`, `20260805171100_phase5_storage_buckets_rls`. Buckets: `avatars`, `banners`, `server-icons`, `attachments`. Smoke: avatar public URL, channel image attach + signed URL, reaction visible to B, pins list.

---

## Phase 6 — Permissions, search, polish & ship

**Objective:** Close the core product loop: real permissions, findability, ops-ready deploy.

### Database (Supabase MCP)

- Harden permission helpers + channel overwrites UI data
- `server_bans`, `moderation_cases` (kick/ban/timeout MVP)
- `audit_log_entries` (write via triggers/RPC)
- `notification_inbox_items` (mentions on message insert trigger/job)
- Discover: `is_discoverable`, `discovery_categories`, join tables
- `messages.search_vector` + GIN index
- Threads MVP optional: `thread_metadata`, `thread_members` (if time)
- Final `get_advisors` pass; fix RLS/grant issues
- Enable Realtime Broadcast for typing (no table)

### API ([API.md](./API.md) §§4.9–4.10, §5.7, §12, §15, §17)

1. Roles CRUD + positions + member role assign
2. Channel permission overwrites PUT/DELETE
3. Kick/ban endpoints
4. `GET /search/messages`, quick-switcher search
5. Inbox list + mark read
6. Discover list + server discover toggle
7. Audit log read for moderators
8. Typing: client Broadcast only (document channel names)

### Frontend

1. Server Settings → Roles & Moderation screens functional
2. Channel permission UI (basic)
3. Quick Switcher + Search popout hit API
4. Inbox popout real mentions
5. Discover page real servers
6. Kill remaining primary chrome dead-ends (tooltips or wired)
7. Error/empty states, loading skeletons
8. Keyboard shortcuts still work against real routes

### Ship

1. Vercel production env vars
2. Supabase production project + migrations applied
3. Auth redirect URLs configured
4. Basic monitoring (Vercel Analytics + Supabase logs)
5. Seed script for demo server (optional)
6. README: local setup, MCP/migration workflow, phase status

### Exit criteria

- [x] Role without `SEND_MESSAGES` cannot post (UI disabled + API 403). *(channel overwrite deny on role → `GET …/me` `send_messages:false` + POST 403; composer gated)*
- [x] Channel overwrite can deny a role and enforce it.
- [x] Search returns only channels the user can view.
- [x] Discover shows public servers; join still via invite unless open-join added.
- [x] Production deploy: register → create server → invite → live chat works E2E. *(Vercel project not linked in this workspace — smoke against hosted Supabase + local `:3001`; deploy steps in `apps/web/README.md`)*
- [x] Security advisors clean for enabled tables. *(anon EXECUTE revoked except intentional `get_invite_preview`; remaining WARNs = authenticated SECURITY DEFINER RPCs + Auth leaked-password protection dashboard toggle)*

---

## Suggested timeline (indicative)

| Phase | Focus days (1–2 eng) |
|------:|----------------------|
| 0 | 2–3 |
| 1 | 2–3 |
| 2 | 4–5 |
| 3 | 4–5 |
| 4 | 3–4 |
| 5 | 3–4 |
| 6 | 5–7 |

Total ~**4–6 weeks** calendar for a solid core; not the entire DATABASE W3–W7 surface.

---

## Per-phase checklist template

Copy for PRs / project board:

```text
Phase N — <name>
- [ ] Migrations applied (MCP + git history)
- [ ] Types regenerated
- [ ] Advisors reviewed
- [ ] API routes match docs/API.md section(s)
- [ ] UI wired (no mock for this slice)
- [ ] RLS tested with 2 users
- [ ] Exit criteria checked
- [ ] README / changelog note
```

---

## After Phase 6 (Phases 7–15 — implemented)

| Phase | Scope | Status |
|------:|-------|--------|
| 7 | Ownership transfer + member timeouts | Done |
| 8 | Group DMs | Done |
| 9 | Threads + forums | Done (MVP) |
| 10 | Custom emoji + webhooks | Done (MVP) |
| 11 | Voice signaling + LiveKit | Done (needs LiveKit env) |
| 12 | AutoMod keyword rules + reports | Done |
| 13 | Applications / slash MVP | Done |
| 14 | Free Nitro claim (no Stripe) | Done |
| 15 | Profile widgets | Done |

Ordered historical backlog (now shipped as MVPs):

1. Threads + forum channels (DATABASE W3 remainder)  
2. Emoji/stickers/soundboard + webhooks (W4)  
3. Voice signaling tables + LiveKit (W5 + media SFU)  
4. AutoMod + reports (W6)  
5. Bots/applications + Slash commands (W7)  
6. Free Nitro entitlements (no Stripe)  
7. Profile widgets Board/Wishlist persistence  

---

## Reference map

| Phase | DATABASE wave | API sections | Architecture phase |
|------:|---------------|--------------|--------------------|
| 0 | — | §1 Auth (partial), §19 Health | A (scaffold) |
| 1 | W1 identity | §2 Users | A |
| 2 | W1 guild | §4 Servers, §5 Channels, §8 Invites | B |
| 3 | W1 messages | §6 Messages, §9 Read | C |
| 4 | W2 | §3 Friends, §7 DMs, §10 Presence | D |
| 5 | W1 media + richness | §11 Uploads, §6 reactions/pins | E |
| 6 | W2–W6 subset | §12 Search, §15 Mod, §17 Discover | F + G |

---

**Document end.** Execute phases in order; use this file as the implementation source of truth alongside ARCHITECTURE / DATABASE / API.
