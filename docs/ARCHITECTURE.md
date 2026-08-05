# Production Architecture

**Product:** Discord-class chat application (frontend prototype → production)  
**Stack:** Next.js 15 · TypeScript · Supabase (Auth, Postgres, Storage, Realtime) · Vercel  
**Status:** Design only — no backend implementation in this document  
**Audience:** Engineering leads implementing Phase 2+

---

## Design principles

1. **Postgres is the source of truth.** UI state is a cache of rows + realtime deltas.
2. **Authorize in the database.** Row Level Security (RLS) is the primary permission boundary; API routes never bypass it with a service role for user-facing reads/writes.
3. **Thin BFF, thick policies.** Next.js Route Handlers / Server Actions orchestrate; Supabase RLS + Postgres functions enforce.
4. **Realtime is additive.** Every mutation must remain correct if the client only polls or refetches; Realtime is for latency, not correctness.
5. **Migrate the shell, keep the UX map.** The current TanStack Start prototype’s routes and surfaces map 1:1 to Next.js App Router; domain names stay Discord-like (`servers`, `channels`, `messages`).

---

## 1. Folder structure

Target monorepo-style Next.js App Router layout (single deployable app on Vercel):

```text
discord-replica/
├── apps/web/                          # Next.js 15 app (or repo root if single package)
│   ├── app/
│   │   ├── (marketing)/
│   │   │   ├── page.tsx               # Landing
│   │   │   ├── layout.tsx
│   │   │   └── legal/...
│   │   ├── (auth)/
│   │   │   ├── login/page.tsx
│   │   │   ├── register/page.tsx
│   │   │   ├── callback/route.ts      # OAuth / magic-link exchange
│   │   │   └── layout.tsx
│   │   ├── (app)/
│   │   │   ├── layout.tsx             # Session gate + AppShell
│   │   │   ├── channels/
│   │   │   │   ├── @me/
│   │   │   │   │   ├── page.tsx       # Friends
│   │   │   │   │   └── [dmId]/page.tsx
│   │   │   │   ├── nitro/page.tsx
│   │   │   │   ├── shop/page.tsx
│   │   │   │   ├── quests/page.tsx
│   │   │   │   └── [serverId]/
│   │   │   │       └── [channelId]/page.tsx
│   │   │   ├── discover/page.tsx
│   │   │   ├── settings/[section]/page.tsx
│   │   │   └── servers/[serverId]/settings/[section]/page.tsx
│   │   ├── api/
│   │   │   ├── health/route.ts
│   │   │   ├── webhooks/
│   │   │   │   └── stripe/route.ts    # Future billing (optional)
│   │   │   ├── invites/
│   │   │   │   └── redeem/route.ts
│   │   │   ├── search/route.ts
│   │   │   └── uploads/
│   │   │       └── sign/route.ts      # Signed Storage URLs
│   │   ├── layout.tsx
│   │   └── globals.css
│   ├── components/
│   │   ├── discord/                   # Port of current UI modules
│   │   ├── marketing/
│   │   └── ui/                        # Shared primitives
│   ├── features/                      # Domain feature modules
│   │   ├── auth/
│   │   ├── servers/
│   │   ├── channels/
│   │   ├── messages/
│   │   ├── dms/
│   │   ├── friends/
│   │   ├── presence/
│   │   ├── voice/                     # Signaling metadata only (phase later)
│   │   ├── media/
│   │   └── settings/
│   ├── lib/
│   │   ├── supabase/
│   │   │   ├── client.ts              # Browser client
│   │   │   ├── server.ts              # Server Components / Route Handlers
│   │   │   ├── middleware.ts          # Cookie session refresh helper
│   │   │   └── admin.ts               # Service role — jobs/webhooks ONLY
│   │   ├── permissions/
│   │   ├── validators/                # Zod schemas shared client/server
│   │   └── utils/
│   ├── hooks/
│   ├── stores/                        # Client UI state (Zustand or similar)
│   ├── types/
│   │   └── database.ts                # Generated from Supabase
│   ├── middleware.ts                  # Auth session refresh + route protection
│   └── package.json
├── supabase/
│   ├── config.toml
│   ├── migrations/                    # Ordered SQL migrations
│   ├── seed.sql
│   └── functions/                     # Edge Functions (optional workers)
│       ├── moderate-message/
│       └── generate-invite/
├── docs/
│   └── ARCHITECTURE.md                # This file
├── packages/                          # Optional shared package(s)
│   └── shared/                        # Zod types, permission constants
└── README.md
```

### Layering rules

| Layer | May import | Must not |
|-------|------------|----------|
| `app/**` pages | `features/*`, `components/*`, `lib/*` | Raw SQL, service-role client |
| `features/*` | `lib/supabase`, `stores`, validators | Other features’ internals (prefer public API of a feature) |
| `lib/supabase/admin` | Only `api/webhooks/**`, Edge Functions, cron | Client components, Server Components for user UI |
| `stores` | Feature hooks | Direct Supabase writes that skip validation |

---

## 2. Database schema

All tables live in `public` (or `app` schema if preferred). Use `uuid` PKs, `timestamptz`, and `auth.users` as the identity root.

### 2.1 Identity & profiles

```text
profiles
  id              uuid PK  → auth.users(id) ON DELETE CASCADE
  username        citext UNIQUE NOT NULL          -- globally unique handle
  display_name    text NOT NULL
  avatar_url      text
  banner_url      text
  bio             text
  status          text NOT NULL DEFAULT 'offline'  -- online|idle|dnd|invisible
  custom_status   text
  accent_color    text
  created_at      timestamptz NOT NULL DEFAULT now()
  updated_at      timestamptz NOT NULL DEFAULT now()

user_settings
  user_id         uuid PK → profiles(id)
  theme           text NOT NULL DEFAULT 'dark'
  locale          text NOT NULL DEFAULT 'en-US'
  message_display text NOT NULL DEFAULT 'cozy'     -- cozy|compact
  notifications   jsonb NOT NULL DEFAULT '{}'
  privacy         jsonb NOT NULL DEFAULT '{}'
  updated_at      timestamptz NOT NULL DEFAULT now()
```

### 2.2 Social graph

```text
friendships
  id              uuid PK
  user_a          uuid NOT NULL → profiles(id)     -- lexicographically smaller id
  user_b          uuid NOT NULL → profiles(id)
  status          text NOT NULL                     -- pending|accepted|blocked
  requested_by    uuid NOT NULL → profiles(id)
  created_at      timestamptz NOT NULL DEFAULT now()
  updated_at      timestamptz NOT NULL DEFAULT now()
  UNIQUE (user_a, user_b)
  CHECK (user_a < user_b)
```

### 2.3 Servers (guilds)

```text
servers
  id              uuid PK
  name            text NOT NULL
  icon_path       text                              -- Storage path
  owner_id        uuid NOT NULL → profiles(id)
  description     text
  is_public       boolean NOT NULL DEFAULT false     -- Discover eligibility
  boost_level     int NOT NULL DEFAULT 0
  created_at      timestamptz NOT NULL DEFAULT now()
  updated_at      timestamptz NOT NULL DEFAULT now()

server_roles
  id              uuid PK
  server_id       uuid NOT NULL → servers(id) ON DELETE CASCADE
  name            text NOT NULL
  color           text
  position        int NOT NULL DEFAULT 0
  permissions     bigint NOT NULL DEFAULT 0         -- bitfield
  is_everyone     boolean NOT NULL DEFAULT false
  mentionable     boolean NOT NULL DEFAULT false
  UNIQUE (server_id, name)

server_members
  server_id       uuid NOT NULL → servers(id) ON DELETE CASCADE
  user_id         uuid NOT NULL → profiles(id) ON DELETE CASCADE
  nickname        text
  joined_at       timestamptz NOT NULL DEFAULT now()
  PRIMARY KEY (server_id, user_id)

server_member_roles
  server_id       uuid NOT NULL
  user_id         uuid NOT NULL
  role_id         uuid NOT NULL → server_roles(id) ON DELETE CASCADE
  PRIMARY KEY (server_id, user_id, role_id)
  FOREIGN KEY (server_id, user_id) → server_members

channel_categories
  id              uuid PK
  server_id       uuid NOT NULL → servers(id) ON DELETE CASCADE
  name            text NOT NULL
  position        int NOT NULL DEFAULT 0

channels
  id              uuid PK
  server_id       uuid NOT NULL → servers(id) ON DELETE CASCADE
  category_id     uuid → channel_categories(id) ON DELETE SET NULL
  name            text NOT NULL
  topic           text
  type            text NOT NULL                     -- text|voice|announcement|forum
  position        int NOT NULL DEFAULT 0
  is_nsfw         boolean NOT NULL DEFAULT false
  created_at      timestamptz NOT NULL DEFAULT now()

channel_permission_overwrites
  id              uuid PK
  channel_id      uuid NOT NULL → channels(id) ON DELETE CASCADE
  target_type     text NOT NULL                     -- role|member
  target_id       uuid NOT NULL                     -- role_id or user_id
  allow           bigint NOT NULL DEFAULT 0
  deny            bigint NOT NULL DEFAULT 0
  UNIQUE (channel_id, target_type, target_id)

invites
  id              uuid PK
  code            text UNIQUE NOT NULL
  server_id       uuid NOT NULL → servers(id) ON DELETE CASCADE
  channel_id      uuid → channels(id) ON DELETE SET NULL
  created_by      uuid NOT NULL → profiles(id)
  max_uses        int
  uses            int NOT NULL DEFAULT 0
  expires_at      timestamptz
  created_at      timestamptz NOT NULL DEFAULT now()
```

### 2.4 Messaging

```text
messages
  id              uuid PK
  channel_id      uuid NOT NULL → channels(id) ON DELETE CASCADE
  author_id       uuid NOT NULL → profiles(id)
  content         text                              -- nullable if attachment-only
  reply_to_id     uuid → messages(id) ON DELETE SET NULL
  edited_at       timestamptz
  deleted_at      timestamptz                       -- soft delete
  pinned          boolean NOT NULL DEFAULT false
  created_at      timestamptz NOT NULL DEFAULT now()
  -- Optional: tsv for search
  -- search_vector tsvector GENERATED ...

message_attachments
  id              uuid PK
  message_id      uuid NOT NULL → messages(id) ON DELETE CASCADE
  storage_path    text NOT NULL
  content_type    text NOT NULL
  size_bytes      bigint NOT NULL
  width           int
  height          int
  created_at      timestamptz NOT NULL DEFAULT now()

message_reactions
  message_id      uuid NOT NULL → messages(id) ON DELETE CASCADE
  user_id         uuid NOT NULL → profiles(id) ON DELETE CASCADE
  emoji           text NOT NULL                     -- unicode or custom :name:id
  created_at      timestamptz NOT NULL DEFAULT now()
  PRIMARY KEY (message_id, user_id, emoji)

message_embeds
  id              uuid PK
  message_id      uuid NOT NULL → messages(id) ON DELETE CASCADE
  payload         jsonb NOT NULL                    -- title, url, description, color, fields
  position        int NOT NULL DEFAULT 0

threads
  id              uuid PK
  channel_id      uuid NOT NULL → channels(id) ON DELETE CASCADE
  starter_message_id uuid → messages(id)
  name            text NOT NULL
  created_by      uuid NOT NULL → profiles(id)
  archived_at     timestamptz
  created_at      timestamptz NOT NULL DEFAULT now()

thread_members
  thread_id       uuid NOT NULL → threads(id) ON DELETE CASCADE
  user_id         uuid NOT NULL → profiles(id) ON DELETE CASCADE
  last_read_at    timestamptz
  PRIMARY KEY (thread_id, user_id)

-- Forum posts can be modeled as threads with type=forum parent channel
```

### 2.5 Direct messages

```text
dm_channels
  id              uuid PK
  is_group        boolean NOT NULL DEFAULT false
  created_at      timestamptz NOT NULL DEFAULT now()

dm_participants
  dm_channel_id   uuid NOT NULL → dm_channels(id) ON DELETE CASCADE
  user_id         uuid NOT NULL → profiles(id) ON DELETE CASCADE
  PRIMARY KEY (dm_channel_id, user_id)

-- DM messages reuse `messages` with channel_id pointing to a synthetic
-- channel row OR a parallel `dm_messages` table. Recommendation:
-- use a unified `messages` table with nullable server_id on channels
-- and dm_channels mapped via `channels.type = 'dm'` rows owned by a
-- system server OR keep dm_messages separate for simpler RLS.
--
-- Chosen approach for this architecture: SEPARATE dm_messages table
-- for clearer RLS and indexing.

dm_messages
  id              uuid PK
  dm_channel_id   uuid NOT NULL → dm_channels(id) ON DELETE CASCADE
  author_id       uuid NOT NULL → profiles(id)
  content         text
  reply_to_id     uuid → dm_messages(id) ON DELETE SET NULL
  edited_at       timestamptz
  deleted_at      timestamptz
  created_at      timestamptz NOT NULL DEFAULT now()
```

### 2.6 Read state, presence, media, audit

```text
channel_read_states
  user_id         uuid NOT NULL → profiles(id)
  channel_id      uuid NOT NULL → channels(id) ON DELETE CASCADE
  last_read_message_id uuid
  last_read_at    timestamptz NOT NULL DEFAULT now()
  PRIMARY KEY (user_id, channel_id)

dm_read_states
  user_id         uuid NOT NULL → profiles(id)
  dm_channel_id   uuid NOT NULL → dm_channels(id) ON DELETE CASCADE
  last_read_at    timestamptz NOT NULL DEFAULT now()
  PRIMARY KEY (user_id, dm_channel_id)

-- Presence is ephemeral: prefer Realtime Presence, not a hot-written table.
-- Optional durable snapshot for “last seen”:
presence_snapshots
  user_id         uuid PK → profiles(id)
  status          text NOT NULL
  custom_status   text
  last_seen_at    timestamptz NOT NULL DEFAULT now()

media_objects
  id              uuid PK
  owner_id        uuid NOT NULL → profiles(id)
  bucket          text NOT NULL
  path            text NOT NULL UNIQUE
  content_type    text NOT NULL
  size_bytes      bigint NOT NULL
  purpose         text NOT NULL                     -- avatar|banner|attachment|server_icon
  created_at      timestamptz NOT NULL DEFAULT now()

audit_logs
  id              uuid PK
  server_id       uuid NOT NULL → servers(id) ON DELETE CASCADE
  actor_id        uuid → profiles(id)
  action          text NOT NULL
  target_type     text
  target_id       uuid
  changes         jsonb
  created_at      timestamptz NOT NULL DEFAULT now()
```

### 2.7 Indexes (critical)

- `messages (channel_id, created_at DESC)` — channel history pagination  
- `messages (channel_id, pinned) WHERE pinned AND deleted_at IS NULL`  
- `dm_messages (dm_channel_id, created_at DESC)`  
- `server_members (user_id)` — “servers for user”  
- `friendships (user_a)`, `(user_b)`, `(requested_by, status)`  
- `invites (code)` unique  
- Optional GIN on `messages.search_vector` for `/api/search`

### 2.8 Triggers & functions (server-side)

| Trigger / RPC | Purpose |
|---------------|---------|
| `handle_new_user` | On `auth.users` insert → create `profiles` + `user_settings` |
| `ensure_everyone_role` | On server create → `@everyone` role + owner membership |
| `normalize_friendship_pair` | Enforce `user_a < user_b` |
| `redeem_invite(code)` | Atomic use-count + membership insert |
| `compute_channel_permissions(user, channel)` | SECURITY DEFINER helper used by RLS |
| `soft_delete_message` | Sets `deleted_at`; hides content from non-moderators |

---

## 3. Entity relationships

```text
auth.users 1──1 profiles 1──1 user_settings
profiles 1──* server_members *──1 servers
servers 1──* server_roles
server_members *──* server_roles (via server_member_roles)
servers 1──* channel_categories 1──* channels
servers 1──* channels
channels 1──* messages 1──* message_attachments
messages 1──* message_reactions
messages 1──* message_embeds
messages 0──1 threads (starter) ; channels 1──* threads
profiles *──* profiles (friendships)
profiles *──* dm_channels (dm_participants)
dm_channels 1──* dm_messages
servers 1──* invites
servers 1──* audit_logs
profiles 1──* media_objects
```

### Relationship diagram (logical)

```mermaid
erDiagram
  auth_users ||--|| profiles : "id"
  profiles ||--|| user_settings : has
  profiles ||--o{ friendships : "user_a/user_b"
  profiles ||--o{ server_members : joins
  servers ||--o{ server_members : has
  servers ||--o{ server_roles : defines
  servers ||--o{ channels : contains
  servers ||--o{ invites : issues
  channels ||--o{ messages : hosts
  messages ||--o{ message_attachments : includes
  messages ||--o{ message_reactions : reacts
  profiles ||--o{ dm_participants : in
  dm_channels ||--o{ dm_participants : has
  dm_channels ||--o{ dm_messages : hosts
```

### Cardinality notes

- A user may own many servers; ownership is `servers.owner_id` plus an Admin role.  
- Channel permission overwrites target either a role or a member.  
- Soft-deleted messages remain for moderators/audit; clients treat `deleted_at IS NOT NULL` as tombstones.  
- Group DMs (`is_group = true`) share the same participant/message model as 1:1 DMs.

---

## 4. Authentication flow

### 4.1 Providers

- Email + password (Supabase Auth)  
- OAuth (Google/Discord/GitHub) as follow-on  
- Magic link / OTP optional  
- Session storage: HTTP-only cookies via `@supabase/ssr` (App Router)

### 4.2 Register

```text
Browser → POST Supabase Auth signUp(email, password, { data: { username, display_name } })
       → Email confirmation (if enabled) OR immediate session
       → DB trigger creates profiles + user_settings
       → Redirect /channels/@me
```

Validation: username uniqueness checked via `profiles` unique constraint; surface conflict as 409-style UX.

### 4.3 Login

```text
Browser → signInWithPassword / OAuth
       → Middleware refreshes session cookies on each request
       → (app) layout loads session; unauthenticated → /login
```

### 4.4 OAuth callback

```text
/auth/callback → exchange code for session → set cookies → redirect to next=
```

### 4.5 Logout

```text
Client/Server Action → supabase.auth.signOut()
                     → clear cookies
                     → redirect /login
```

### 4.6 Session gate (middleware)

| Path prefix | Rule |
|-------------|------|
| `/`, `/login`, `/register`, `/legal` | Public |
| `/auth/callback` | Public (code exchange) |
| `/channels/**`, `/discover`, `/settings/**`, `/servers/**` | Require valid session |
| `/api/**` (user) | Require session except webhooks (signature-verified) |

### 4.7 Security controls

- Never expose `service_role` to the browser.  
- CSRF: same-site cookies + Origin checks on mutating Route Handlers.  
- Rate-limit auth endpoints (Supabase + Vercel WAF / Upstash later).  
- MFA: enable when moving beyond MVP (Supabase MFA).

---

## 5. API routes

Prefer **Server Actions** for form-like mutations and **Route Handlers** for webhooks, signed uploads, and search. Most CRUD can be **direct Supabase client calls from the server/browser under RLS**; API routes exist where orchestration, secrets, or atomic multi-step logic is required.

### 5.1 Route Handler map

| Method & path | Purpose | Auth |
|---------------|---------|------|
| `GET /api/health` | Deploy health | Public |
| `POST /api/auth/callback` | OAuth PKCE exchange (if not using App Router page) | Public |
| `POST /api/invites/redeem` | Redeem invite code → membership | Session |
| `POST /api/uploads/sign` | Create signed upload URL + `media_objects` row | Session |
| `DELETE /api/uploads/[id]` | Delete object + Storage file | Session + ownership |
| `GET /api/search` | Full-text search across accessible channels | Session |
| `POST /api/servers` | Create server (icon optional) | Session |
| `POST /api/servers/[id]/channels` | Create channel (or Server Action) | Session + MANAGE_CHANNELS |
| `PATCH /api/messages/[id]` | Edit message | Session + author |
| `DELETE /api/messages/[id]` | Soft-delete | Session + author or MANAGE_MESSAGES |
| `POST /api/webhooks/stripe` | Billing events | Stripe signature |
| `POST /api/presence/heartbeat` | Optional last-seen write (throttled) | Session |

### 5.2 Server Actions (examples)

Colocate under `features/*/actions.ts`:

- `createServer`, `updateServer`, `deleteServer`  
- `createChannel`, `updateChannelPermissionOverwrites`  
- `sendMessage`, `toggleReaction`, `pinMessage`  
- `sendFriendRequest`, `acceptFriendRequest`, `blockUser`  
- `updateProfile`, `updateUserSettings`  
- `createInvite`, `revokeInvite`

Each action: validate with Zod → get user-scoped Supabase client → mutate → revalidate tags/paths.

### 5.3 What stays client-direct (RLS)

- Paginated message fetch (`range` + `order`)  
- Subscribe to Realtime channels  
- Read member lists, channel lists, friend lists  
- Optimistic UI with rollback on error

### 5.4 Caching & revalidation

- Server Components: `fetch`/`supabase` with `unstable_cache` or `revalidateTag('server:{id}')`.  
- After mutations: `revalidateTag` for server shell; messages rely on Realtime + local cache, not full RSC refresh per keystroke.

---

## 6. Realtime architecture

### 6.1 Transport

Supabase Realtime over WebSocket:

1. **Postgres Changes** — authoritative event stream for rows  
2. **Presence** — ephemeral online status / voice lobby occupancy  
3. **Broadcast** — typing indicators, ephemeral UI signals (not stored)

### 6.2 Channel naming convention

| Topic | Filter / payload | Subscribers |
|-------|------------------|-------------|
| `server:{serverId}` | members, roles, channels, invites | Members of server |
| `channel:{channelId}` | messages.*, reactions, pins | Users with VIEW_CHANNEL |
| `dm:{dmChannelId}` | dm_messages.* | Participants only |
| `user:{userId}` | friendship updates, dm creates, mentions | That user only |
| `presence:server:{serverId}` | Presence sync | Members |
| `presence:global:{userId}` | Friends’ status | Friends graph |

Private channels must use Realtime **authorization** (RLS-aware) so non-members cannot subscribe by guessing IDs.

### 6.3 Client subscription lifecycle

```text
Enter channel view
  → fetch last N messages (REST)
  → subscribe postgres_changes on messages WHERE channel_id = X
  → on INSERT/UPDATE/DELETE → merge into query cache
Leave channel / unmount
  → unsubscribe
```

### 6.4 Message fan-out model

```mermaid
sequenceDiagram
  participant ClientA
  participant Next as NextServerOrClient
  participant DB as Postgres
  participant RT as Realtime
  participant ClientB

  ClientA->>Next: sendMessage (RLS insert)
  Next->>DB: INSERT messages
  DB->>RT: wal change
  RT->>ClientA: postgres_changes INSERT
  RT->>ClientB: postgres_changes INSERT
  ClientB->>ClientB: append to TanStack Query cache
```

### 6.5 Typing indicators

- Broadcast on `channel:{id}` with `{ userId, expiresAt }`  
- No DB write  
- Clients show typing for ~3–8s; debounce sends

### 6.6 Presence

- Join `presence:server:{id}` on server select  
- Track `{ userId, status, customStatus, device }`  
- Sync friends’ presence via filtered topics or a lightweight friends presence room  
- Persist `presence_snapshots` at most once per minute per user (optional)

### 6.7 Ordering & idempotency

- Clients key messages by `id` (uuid generated client-side or returned from insert).  
- Optimistic messages use temp ids replaced on ack.  
- Sort by `(created_at, id)` to stabilize ties.

### 6.8 Scale considerations

- Partition heavy Realtime by channel, not whole server, for message traffic.  
- Cap history payload; use cursor pagination (`before=messageId`).  
- Voice/video media is **out of band** (LiveKit/Daily later); only signaling metadata may use Broadcast.

---

## 7. File upload flow

### 7.1 Buckets

| Bucket | Public | Contents | Max size (MVP) |
|--------|--------|----------|----------------|
| `avatars` | Public read | Profile avatars | 5 MB |
| `banners` | Public read | Profile/server banners | 10 MB |
| `server-icons` | Public read | Server icons | 5 MB |
| `attachments` | Private | Message files/images | 25 MB (Nitro later) |

### 7.2 Happy path (attachments)

```text
1. Client selects file → validate type/size locally
2. POST /api/uploads/sign { purpose, contentType, size, filename }
3. Server:
   - Authn user
   - Quota / MIME allow-list check
   - Insert media_objects (pending)
   - createSignedUploadUrl(bucket, path)
4. Client PUT file directly to Storage signed URL
5. Client confirms → Server Action attachMediaToMessage OR include path in sendMessage
6. RLS ensures only channel members can create signed download URLs for private attachments
```

### 7.3 Path convention

```text
avatars/{userId}/{uuid}.webp
banners/{userId}/{uuid}.webp
server-icons/{serverId}/{uuid}.webp
attachments/{serverId|dm}/{channelId}/{messageId}/{uuid}.{ext}
```

### 7.4 Processing

- Prefer client-side image resize/compress before upload for avatars.  
- Optional Edge Function: virus scan / strip EXIF / generate thumbnails into `attachments/thumbs/`.  
- Never trust client-declared `content_type`; verify magic bytes server-side when confirming.

### 7.5 Deletion

- Soft-delete message → retain file for retention window OR hard-delete Storage object via webhook/cron.  
- Orphan GC job: `media_objects` without message reference older than N days.

---

## 8. Permissions model

### 8.1 Bitfield permissions (server/channel)

Inspired by Discord’s model; store as `bigint` bitflags on `server_roles.permissions` and overwrites.

| Bit | Name | Meaning |
|-----|------|---------|
| 0 | VIEW_CHANNEL | See channel |
| 1 | SEND_MESSAGES | Post in text |
| 2 | MANAGE_MESSAGES | Delete/pin others’ messages |
| 3 | MANAGE_CHANNELS | Create/edit/delete channels |
| 4 | MANAGE_ROLES | Edit roles below self |
| 5 | KICK_MEMBERS | Kick |
| 6 | BAN_MEMBERS | Ban |
| 7 | INVITE_CREATE | Create invites |
| 8 | ADMINISTRATOR | All permissions (owner-equivalent care) |
| 9 | CONNECT | Join voice |
| 10 | SPEAK | Speak in voice |
| 11 | ATTACH_FILES | Upload attachments |
| 12 | ADD_REACTIONS | React |
| 13 | MENTION_EVERYONE | @everyone/@here |
| 14 | MANAGE_SERVER | Edit server settings |

### 8.2 Resolution order

```text
1. If user is servers.owner_id → full access
2. If any role has ADMINISTRATOR → full access
3. Start from @everyone permissions
4. OR in all other member roles (by position)
5. Apply channel role overwrites (deny then allow)
6. Apply channel member overwrites (deny then allow)
```

Implement as a stable Postgres function `has_channel_perm(user_id, channel_id, perm)` used inside RLS policies.

### 8.3 RLS policy sketch

| Table | SELECT | INSERT | UPDATE | DELETE |
|-------|--------|--------|--------|--------|
| `profiles` | Public fields readable by authenticated; private email never in this table | Trigger-only | Own row | Forbidden |
| `servers` | Member or public discover | Authenticated | Owner / MANAGE_SERVER | Owner |
| `server_members` | Fellow members | Via invite RPC / owner | Self nickname | Leave / kick with perm |
| `channels` | VIEW_CHANNEL | MANAGE_CHANNELS | MANAGE_CHANNELS | MANAGE_CHANNELS |
| `messages` | VIEW_CHANNEL + not deleted (or mod) | SEND_MESSAGES | Author content | Soft-delete author or MANAGE_MESSAGES |
| `dm_*` | Participant only | Participant | Author | Author / participant leave |
| `friendships` | Involved users | Involved | Involved | Involved |
| `invites` | Members with INVITE_CREATE or all members (product choice) | INVITE_CREATE | Creator / MANAGE_SERVER | Same |
| `audit_logs` | MANAGE_SERVER | Trigger only | Forbidden | Forbidden |

### 8.4 Application-level checks

- UI hides controls the user cannot use (optimistic UX).  
- **Never rely on UI hiding alone** — RLS is mandatory.  
- Service role used only for: Stripe webhooks, cron GC, emergency moderation tooling with audit.

---

## 9. State management strategy

### 9.1 Three layers

| Layer | Tool | Holds |
|-------|------|-------|
| Server truth | Postgres + RSC loaders | Initial shells: servers list, channel list, first message page |
| Async cache | TanStack Query | Messages, members, friends, search; invalidated by mutations + Realtime |
| Ephemeral UI | Zustand (or React context for tiny slices) | Mute/deafen toggles, open modals, composer draft, reply target, members panel open, quick switcher, local voice UI state |

### 9.2 Query key design

```text
['servers']
['server', serverId]
['channels', serverId]
['messages', channelId, { cursor }]
['members', serverId]
['friends', status]
['dm', dmId]
['profile', userId]
['settings', 'me']
```

### 9.3 Realtime → cache bridge

Feature hook `useChannelMessages(channelId)`:

1. `useInfiniteQuery` for history  
2. `useEffect` subscribe to Realtime  
3. On event: `queryClient.setQueryData` merge  
4. On unmount: unsubscribe  

### 9.4 Optimistic updates

- Send message: prepend optimistic row → replace on success → rollback on failure  
- Reactions: toggle locally → reconcile with server row  
- Friend accept: move between Pending/Online lists immediately  

### 9.5 Form state

- react-hook-form + Zod for settings, create-server, create-channel  
- Server Actions return typed `ActionResult` unions  

### 9.6 What not to put in global stores

- Full message history  
- Entire member lists for all servers  
- Auth session (owned by Supabase SSR cookies + `useUser` helper)

### 9.7 Migration from current prototype

| Prototype (`DiscordAppProvider`) | Production |
|----------------------------------|------------|
| `extraMessages` | TanStack Query + Realtime |
| `servers` local array | `['servers']` query |
| `modal` / `profileUserId` | Zustand UI store |
| `muted` / `deafened` | Zustand + optional persist |
| `localStorage dc-session` | Supabase Auth cookies |

---

## 10. Feature implementation order

Ship vertical slices that are demoable and RLS-complete. Do not build Realtime before basic CRUD works.

### Phase A — Platform foundation

1. Next.js 15 App Router scaffold + port design tokens / shell UI  
2. Supabase project, migrations, generated types  
3. Auth (register/login/logout/callback) + `profiles` trigger  
4. Middleware session gate  
5. Empty authenticated home (Friends shell with empty states)

**Exit criteria:** Real user can sign up, land in app, sign out.

### Phase B — Servers & channels (read/write)

6. Create server + default channels + `@everyone`  
7. Server rail + channel sidebar from DB  
8. Invite create/redeem + join flow  
9. Channel CRUD + browse channels  
10. Server settings (overview, roles skeleton)

**Exit criteria:** Two users can join the same server via invite and see the same channel list.

### Phase C — Messaging MVP

11. Send/list text messages (pagination)  
12. RLS for VIEW/SEND  
13. Realtime inserts on active channel  
14. Edit / soft-delete own messages  
15. Replies + basic markdown/linkification  
16. Read states + unread badges  

**Exit criteria:** Live two-user chat in a text channel without refresh.

### Phase D — Social & DMs

17. Friend requests / accept / block  
18. Friends tabs (Online/All/Pending/Blocked)  
19. DM channels + DM realtime  
20. Presence (Realtime Presence + status picker)

**Exit criteria:** Friends list and 1:1 DMs work end-to-end.

### Phase E — Media & richness

21. Signed uploads for avatars/server icons  
22. Message attachments + image previews  
23. Reactions  
24. Pins + pin popout  
25. Embeds (link unfurl worker — can be deferred)

### Phase F — Permissions depth

26. Role bitfields + channel overwrites UI  
27. Kick/ban + audit log  
28. Search API across permitted channels  
29. Threads (if still in scope)

### Phase G — Discover, polish, ops

30. Public server discover (curated/`is_public`)  
31. Inbox/mentions derived from messages  
32. Typing indicators (Broadcast)  
33. Observability: Sentry, Supabase logs, Vercel Analytics  
34. Load testing Realtime fan-out  
35. Backup/retention policies  

### Explicitly deferred (post-MVP product)

- Nitro/Shop/Quests billing (Stripe)  
- Voice/video media (LiveKit or similar) — keep UI stubs until signaling design  
- Forum channels advanced UX  
- Mobile native apps  
- Message search at Discord scale (OpenSearch) — Postgres FTS first  

---

## Deployment topology (Vercel + Supabase)

```mermaid
flowchart TB
  users[Browsers]
  vercel[Vercel_Edge_and_Node]
  supabaseAPI[Supabase_API_Gateway]
  auth[GoTrue_Auth]
  rest[PostgREST]
  realtime[Realtime]
  storage[Storage_S3]
  db[(PostgreSQL)]

  users --> vercel
  users --> supabaseAPI
  vercel --> supabaseAPI
  supabaseAPI --> auth
  supabaseAPI --> rest
  supabaseAPI --> realtime
  supabaseAPI --> storage
  rest --> db
  auth --> db
  realtime --> db
  storage --> db
```

### Environments

| Env | Vercel | Supabase |
|-----|--------|----------|
| `development` | `localhost` | Local CLI (`supabase start`) or dedicated dev project |
| `preview` | Preview deployments | Shared staging project (branch DBs optional) |
| `production` | Production project | Production project; protected migrations |

### Secrets

- `NEXT_PUBLIC_SUPABASE_URL`  
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`  
- `SUPABASE_SERVICE_ROLE_KEY` (server-only)  
- Optional: `STRIPE_*`, `SENTRY_DSN`

---

## Non-functional requirements

| Concern | Approach |
|---------|----------|
| Latency | RSC for shell; Realtime for messages; CDN for public media |
| Consistency | Strong for membership/invites (RPC); eventual for presence |
| Durability | Supabase PITR in production; migration-reviewed schema |
| Privacy | RLS default-deny; private attachment buckets |
| Compliance | Soft-delete + export tooling later (GDPR data export job) |
| Abuse | Rate limits on send/invite/upload; report table later |

---

## Mapping from current frontend prototype

| Current surface | Production backing |
|-----------------|-------------------|
| `src/lib/discord-data.ts` mocks | Postgres tables above |
| `DiscordAppProvider` | TanStack Query + Zustand |
| `dc-session` localStorage | Supabase Auth cookies |
| Create Server modal | `servers` insert + trigger |
| Composer send | `messages` / `dm_messages` insert + Realtime |
| Profile modal | `profiles` + Storage avatars |
| User Settings | `user_settings` jsonb + typed columns |
| Voice stage UI | Presence room now; media SFU later |
| Discover page | `servers.is_public` + search |

---

## Decision log (locked for MVP)

1. **Unified vs split DM tables:** Split `dm_messages` for simpler RLS.  
2. **Permission storage:** Bitfield `bigint`, Discord-compatible mental model.  
3. **Primary mutation path:** User-scoped Supabase client + RLS; Route Handlers for invites/uploads/search/webhooks.  
4. **Realtime:** Postgres Changes for messages; Presence for status; Broadcast for typing.  
5. **Next.js over TanStack Start for production:** Aligns with Vercel + SSR cookie auth ecosystem; port UI components, not the mock data layer.

---

## Next step after this document

Do **not** jump to voice or Nitro. Implement **Phase A → B → C** until two authenticated users can chat live in a shared channel with RLS enforced. Only then expand social, media, and permissions depth.
