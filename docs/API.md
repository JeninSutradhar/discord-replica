# API Specification

**Product:** Discord-class chat platform  
**Style:** First-party REST API on Next.js 15 Route Handlers (`/api/v1/...`)  
**Auth store:** Supabase Auth (HTTP-only cookies via `@supabase/ssr`)  
**Authorization:** Postgres RLS + permission bitfields ([`docs/DATABASE.md`](./DATABASE.md))  
**Companion:** [`docs/ARCHITECTURE.md`](./ARCHITECTURE.md)  
**Status:** Design only — **do not implement from this file yet**

This document defines **every application endpoint** the clients need. Where Supabase Auth or Storage signed URLs are used, they are specified explicitly. Clients must **never** receive or call with `service_role`.

---

## 0. Conventions

### 0.1 Base URL

| Environment | Base |
|-------------|------|
| Local | `http://localhost:3000/api/v1` |
| Production | `https://{app-domain}/api/v1` |

Supabase Auth / Storage host: `https://{project-ref}.supabase.co` (documented in §1 and §11).

### 0.2 Content type

- Request bodies: `application/json` unless `multipart/form-data` (not used; uploads go to Storage signed URLs).
- Responses: `application/json; charset=utf-8`.

### 0.3 Authentication

| Mode | How |
|------|-----|
| **Session** | Valid Supabase session cookie (SSR). Server resolves `auth.uid()` via `getUser()`. |
| **Public** | No session. |
| **Signature** | Webhook HMAC / Stripe signature; no user session. |
| **Webhook token** | Incoming Discord-style webhook via hashed token path (server-side verify). |

Unless noted, endpoints require **Session**.

Authorization data must **not** be taken from user-editable `user_metadata` / JWT `user_metadata`. Prefer DB membership + RLS; staff flags live in `profiles.flags` or `app_metadata` only if refreshed carefully.

### 0.4 Common headers

| Header | Required | Notes |
|--------|----------|-------|
| `Cookie` | Session routes | Set by Auth |
| `Origin` / `Referer` | Mutations | Same-site CSRF check |
| `Idempotency-Key` | Optional on creates | UUID; replay-safe for 24h |
| `X-Client-Version` | Optional | Telemetry |

### 0.5 Pagination

Cursor pagination (preferred for messages):

```json
{
  "data": [],
  "pagination": {
    "next_cursor": "uuid-or-null",
    "prev_cursor": "uuid-or-null",
    "has_more": true
  }
}
```

Query params: `limit` (1–100, default 50), `before` / `after` (message id or ISO timestamp as documented per route).

### 0.6 Envelope & errors

Success (single resource):

```json
{ "data": { } }
```

Success (list):

```json
{ "data": [ ], "pagination": { } }
```

Error:

```json
{
  "error": {
    "code": "FORBIDDEN",
    "message": "Missing SEND_MESSAGES permission",
    "details": { "permission": "SEND_MESSAGES" },
    "request_id": "uuid"
  }
}
```

| HTTP | `error.code` | Meaning |
|------|--------------|---------|
| 400 | `VALIDATION_ERROR` | Zod / schema failure |
| 401 | `UNAUTHORIZED` | Missing/invalid session |
| 403 | `FORBIDDEN` | Authenticated but RLS/perm denied |
| 404 | `NOT_FOUND` | Resource missing or invisible |
| 409 | `CONFLICT` | Unique violation / state conflict |
| 410 | `GONE` | Soft-deleted / expired invite |
| 413 | `PAYLOAD_TOO_LARGE` | Upload/body limits |
| 415 | `UNSUPPORTED_MEDIA_TYPE` | Bad MIME |
| 422 | `UNPROCESSABLE` | Semantic rule failed |
| 429 | `RATE_LIMITED` | Too many requests |
| 500 | `INTERNAL` | Unexpected |
| 503 | `SERVICE_UNAVAILABLE` | Dependency down |

### 0.7 Validation

All bodies/queries validated with **Zod** (shared package). Field rules below are normative; strings trimmed; UUIDs must be v4/v7.

### 0.8 Transport split (important)

| Concern | Mechanism |
|---------|-----------|
| CRUD listed here | `/api/v1/*` Route Handlers or Server Actions mapped 1:1 to these routes |
| Live updates | Supabase Realtime (not REST) — see ARCHITECTURE §6 |
| Login/register session | Supabase Auth JS + `/api/v1/auth/*` BFF where needed |
| File bytes | Direct to Storage signed URL after `/uploads/sign` |

---

## 1. Auth & session

### 1.1 `POST /api/v1/auth/register`

**Auth:** Public  
**Purpose:** Create account (wraps Supabase `signUp`; profile trigger fills `profiles`).

**Body:**
```json
{
  "email": "user@example.com",
  "password": "string min 8",
  "username": "citext 2-32 [a-z0-9_]",
  "display_name": "string 1-32"
}
```

**Validation:** email format; password complexity policy; username regex + reserved list.

**Response `201`:**
```json
{
  "data": {
    "user_id": "uuid",
    "session": null,
    "email_confirmation_required": true
  }
}
```
If confirmations disabled, `session` may be omitted and cookies set.

**Errors:** `409` username/email taken; `400` validation; `429` auth rate limit.

---

### 1.2 `POST /api/v1/auth/login`

**Auth:** Public  

**Body:**
```json
{ "email": "string", "password": "string" }
```

**Response `200`:** `{ "data": { "user_id": "uuid" } }` + Set-Cookie session.

**Errors:** `401` invalid credentials; `403` banned/disabled; `429`.

---

### 1.3 `POST /api/v1/auth/logout`

**Auth:** Session  

**Body:** empty `{}` or none  

**Response `204`:** clears cookies.

**Errors:** `401`.

---

### 1.4 `GET /api/v1/auth/session`

**Auth:** Session (or Public returning null)

**Response `200`:**
```json
{
  "data": {
    "user": {
      "id": "uuid",
      "email": "string",
      "profile": { "$ref": "Profile" }
    }
  }
}
```

**Errors:** `401` if route configured strict.

---

### 1.5 `GET /api/v1/auth/callback`

**Auth:** Public  
**Purpose:** OAuth PKCE code exchange (`?code=`).

**Query:** `code` string; `next` optional path (allowlist relative paths only).

**Response:** `302` redirect to `next` or `/channels/@me`.

**Errors:** `400` missing/invalid code; redirect to `/login?error=oauth`.

---

### 1.6 `POST /api/v1/auth/oauth/{provider}/start`

**Auth:** Public  
**Providers:** `google` | `github` | `discord`

**Body:** `{ "redirect_to": "/channels/@me" }`  

**Response `200`:** `{ "data": { "url": "https://..." } }`

**Errors:** `400` unknown provider.

---

### 1.7 `POST /api/v1/auth/password/forgot`

**Auth:** Public  
**Body:** `{ "email": "string" }`  
**Response `204`:** always (no email enumeration).  
**Errors:** `429`.

---

### 1.8 `POST /api/v1/auth/password/reset`

**Auth:** Public (recovery token in body or cookie from Supabase flow)

**Body:** `{ "password": "string min 8" }`  
**Response `204`**  
**Errors:** `400` weak password; `401` invalid recovery session.

---

## 2. Users & profiles

### Shared `Profile` object

```json
{
  "id": "uuid",
  "username": "string",
  "display_name": "string",
  "avatar_url": "string|null",
  "banner_url": "string|null",
  "bio": "string|null",
  "pronouns": "string|null",
  "accent_color": "string|null",
  "status": "online|idle|dnd|invisible",
  "custom_status": "string|null",
  "premium_type": 0,
  "created_at": "iso"
}
```

---

### 2.1 `GET /api/v1/users/me`

**Auth:** Session  
**Response `200`:** `{ "data": { "profile": Profile, "settings": UserSettings } }`  
**Errors:** `401`.

---

### 2.2 `PATCH /api/v1/users/me`

**Auth:** Session  

**Body (all optional):**
```json
{
  "display_name": "string 1-32",
  "bio": "string max 190",
  "pronouns": "string max 40",
  "accent_color": "#RRGGBB",
  "avatar_media_id": "uuid|null",
  "banner_media_id": "uuid|null"
}
```

**Validation:** media must be owned + `purpose` match; color hex.

**Response `200`:** `{ "data": Profile }`  
**Errors:** `400`, `403` media not owned, `409` if username change added later.

---

### 2.3 `PATCH /api/v1/users/me/username`

**Auth:** Session  
**Body:** `{ "username": "string", "password": "string" }`  
**Response `200`:** Profile  
**Errors:** `401` bad password; `409` taken; `429` change cooldown.

---

### 2.4 `GET /api/v1/users/{userId}`

**Auth:** Session  
**Response `200`:** `{ "data": ProfilePublic }` (respects block/privacy)  
**Errors:** `404` if blocked or missing.

---

### 2.5 `GET /api/v1/users/{userId}/profile`

**Auth:** Session  
**Purpose:** Full profile modal (widgets, connections visibility, mutual servers).

**Response `200`:**
```json
{
  "data": {
    "profile": {},
    "widgets": [],
    "connections": [],
    "mutual_server_ids": ["uuid"],
    "relationship": "none|pending_outgoing|pending_incoming|friends|blocked"
  }
}
```

**Errors:** `404`.

---

### 2.6 `PUT /api/v1/users/me/settings`

**Auth:** Session  
**Body:** partial `UserSettings` jsonb sections (`theme`, `appearance`, `notifications`, …)  
**Validation:** per-section Zod schemas; unknown keys rejected.  
**Response `200`:** settings  
**Errors:** `400`, `401`.

---

### 2.7 `PATCH /api/v1/users/me/status`

**Auth:** Session  

**Body:**
```json
{
  "status": "online|idle|dnd|invisible",
  "custom_status": "string max 128",
  "custom_status_emoji": "string|null",
  "custom_status_expires_at": "iso|null"
}
```

**Response `200`:** presence snapshot  
**Errors:** `400`.

---

### 2.8 `PUT /api/v1/users/me/notes/{targetUserId}`

**Auth:** Session  
**Body:** `{ "note": "string max 256" }`  
**Response `200`:** `{ "data": { "note": "string" } }`  
**Errors:** `404` target.

---

### 2.9 `GET /api/v1/users/me/notes/{targetUserId}`

**Auth:** Session  
**Response `200`:** note or empty string  
**Errors:** `401`.

---

### 2.10 Profile widgets

#### `GET /api/v1/users/{userId}/widgets` — Session — list widgets  
#### `POST /api/v1/users/me/widgets` — Session  

**Body:** `{ "type": "game|wishlist|custom", "title": "string", "payload": {}, "image_media_id": "uuid|null", "position": 0 }`  

**Response `201`:** widget  
**Errors:** `400`, `403` inventory/nitro gate optional.

#### `PATCH /api/v1/users/me/widgets/{widgetId}` — Session — update  
#### `DELETE /api/v1/users/me/widgets/{widgetId}` — Session — `204`  
#### `PUT /api/v1/users/me/widgets/reorder` — Session — `{ "ordered_ids": ["uuid"] }`

---

### 2.11 Connections

#### `GET /api/v1/users/me/connections` — Session  
#### `POST /api/v1/users/me/connections/{type}/link/start` — Session — `{ "data": { "url": "..." } }`  
#### `DELETE /api/v1/users/me/connections/{connectionId}` — Session — `204`  
#### `PATCH /api/v1/users/me/connections/{connectionId}` — Session — `{ "visibility": 0|1 }`

**Errors:** `404`, `409` already linked.

---

### 2.12 Devices

#### `GET /api/v1/users/me/devices`  
#### `POST /api/v1/users/me/devices` — `{ "device_name", "platform", "push_token?" }` → `201`  
#### `DELETE /api/v1/users/me/devices/{deviceId}` → `204`

---

### 2.13 Authorized apps

#### `GET /api/v1/users/me/authorized-apps`  
#### `DELETE /api/v1/users/me/authorized-apps/{applicationId}` → `204`

---

## 3. Friends & blocks

### 3.1 `GET /api/v1/friends`

**Query:** `status=online|all|pending|blocked` (default `all`)  
**Response `200`:** `{ "data": [ { "user": Profile, "activity": "string|null", "since": "iso" } ] }`

---

### 3.2 `POST /api/v1/friends/requests`

**Body:** `{ "username": "string" }` **or** `{ "user_id": "uuid" }`  
**Response `201`:** friendship  
**Errors:** `404` user; `409` already friends/pending; `403` blocked; `400` self.

---

### 3.3 `POST /api/v1/friends/requests/{friendshipId}/accept`

**Response `200`:** friendship `accepted`  
**Errors:** `404`, `403` not recipient.

---

### 3.4 `POST /api/v1/friends/requests/{friendshipId}/reject`  
### 3.5 `DELETE /api/v1/friends/requests/{friendshipId}` (cancel outgoing)

**Response `204`**  
**Errors:** `404`, `403`.

---

### 3.6 `DELETE /api/v1/friends/{userId}`

**Purpose:** Unfriend  
**Response `204`**  
**Errors:** `404`.

---

### 3.7 `POST /api/v1/users/{userId}/block`

**Response `201`:** block row (also clears friendship)  
**Errors:** `400` self; `409` already.

---

### 3.8 `DELETE /api/v1/users/{userId}/block`

**Response `204`**

---

## 4. Servers

### Shared `Server` object

```json
{
  "id": "uuid",
  "name": "string",
  "description": "string|null",
  "icon_url": "string|null",
  "banner_url": "string|null",
  "owner_id": "uuid",
  "features": [],
  "premium_tier": 0,
  "verification_level": 0,
  "approximate_member_count": 0,
  "joined_at": "iso|null"
}
```

---

### 4.1 `GET /api/v1/servers`

**Purpose:** Servers for current user  
**Response `200`:** `{ "data": [Server] }`

---

### 4.2 `POST /api/v1/servers`

**Auth:** Session  
**Invokes RPC:** `create_server`

**Body:**
```json
{
  "name": "string 2-100",
  "icon_media_id": "uuid|null",
  "template_code": "string|null"
}
```

**Response `201`:**
```json
{
  "data": {
    "server": {},
    "default_channel_id": "uuid"
  }
}
```

**Errors:** `400`, `403` media, `429` server create quota.

---

### 4.3 `GET /api/v1/servers/{serverId}`

**Auth:** Session + member (or discoverable public preview subset)  
**Response `200`:** Server detail  
**Errors:** `404`.

---

### 4.4 `PATCH /api/v1/servers/{serverId}`

**Auth:** Session + `MANAGE_SERVER` / owner  

**Body (optional fields):** name, description, icon/banner media ids, verification_level, system_channel_id, afk_*, preferred_locale, features toggles allowed to owner.

**Response `200`:** Server  
**Errors:** `400`, `403`, `404`.

---

### 4.5 `DELETE /api/v1/servers/{serverId}`

**Auth:** Owner only  
**Body:** `{ "confirm_name": "string" }` must match server name  
**Response `204`**  
**Errors:** `403`, `422` confirm mismatch.

---

### 4.6 `POST /api/v1/servers/{serverId}/transfer`

**Auth:** Owner  
**Body:** `{ "new_owner_id": "uuid" }` (must be member)  
**Response `200`:** Server  
**Errors:** `422` not member; `403`.

---

### 4.7 `POST /api/v1/servers/{serverId}/leave`

**Auth:** Member (not owner unless transferred)  
**Response `204`**  
**Errors:** `422` owner must transfer first.

---

### 4.8 Members

#### `GET /api/v1/servers/{serverId}/members`

**Query:** `limit`, `after`, `query` (name search)  
**Response:** members with roles + profile snippet  
**Errors:** `403` not member.

#### `GET /api/v1/servers/{serverId}/members/{userId}`

#### `PATCH /api/v1/servers/{serverId}/members/@me`

**Body:** `{ "nickname": "string|null", "avatar_media_id?", "banner_media_id?", "bio?" }`  
**Auth:** self (+ nitro rules for per-server profile optional)

#### `PATCH /api/v1/servers/{serverId}/members/{userId}`

**Auth:** `MANAGE_NICKNAMES` / `MODERATE_MEMBERS`  
**Body:** `{ "nickname?", "mute?", "deaf?", "communication_disabled_until?" }`

#### `PUT /api/v1/servers/{serverId}/members/{userId}/roles`

**Auth:** `MANAGE_ROLES`  
**Body:** `{ "role_ids": ["uuid"] }`  
**Validation:** cannot assign roles ≥ self position; cannot remove @everyone.

#### `DELETE /api/v1/servers/{serverId}/members/{userId}`

**Auth:** `KICK_MEMBERS`  
**Body:** `{ "reason?": "string max 512" }` → `204`

---

### 4.9 Roles

#### `GET /api/v1/servers/{serverId}/roles`  
#### `POST /api/v1/servers/{serverId}/roles`

**Body:**
```json
{
  "name": "string",
  "color": 0,
  "hoist": false,
  "mentionable": false,
  "permissions": "stringified bigint"
}
```

#### `PATCH /api/v1/servers/{serverId}/roles/{roleId}`  
#### `DELETE /api/v1/servers/{serverId}/roles/{roleId}` — not `@everyone`  
#### `PATCH /api/v1/servers/{serverId}/roles/positions`

**Body:** `{ "positions": [ { "id": "uuid", "position": 1 } ] }`  
**Errors:** `403` hierarchy; `400`.

---

### 4.10 Bans

#### `GET /api/v1/servers/{serverId}/bans` — `BAN_MEMBERS`  
#### `PUT /api/v1/servers/{serverId}/bans/{userId}` — `{ "reason?", "delete_message_seconds?": 0..604800 }`  
#### `DELETE /api/v1/servers/{serverId}/bans/{userId}` — unban  

**Errors:** `403`, `404`, `422` cannot ban owner/higher role.

---

### 4.11 Welcome / onboarding / boosts

#### `GET|PATCH /api/v1/servers/{serverId}/welcome-screen`  
#### `GET|PATCH /api/v1/servers/{serverId}/onboarding`  
#### `GET /api/v1/servers/{serverId}/boosts`  
#### `POST /api/v1/servers/{serverId}/boosts` — spend entitlement  
#### `DELETE /api/v1/servers/{serverId}/boosts/{boostId}` — end own boost  

**Auth:** manage server for PATCH; member for GET; boosts need entitlement.

---

### 4.12 Templates

#### `POST /api/v1/servers/{serverId}/templates` — `{ "name", "description?" }` → code  
#### `GET /api/v1/templates/{code}` — Public/Session  
#### `POST /api/v1/templates/{code}/create-server` — Session → same as create server from snapshot  
#### `DELETE /api/v1/servers/{serverId}/templates/{code}` — owner  

---

## 5. Channels & permissions

### 5.1 `GET /api/v1/servers/{serverId}/channels`

**Auth:** Member (filtered by `VIEW_CHANNEL`)  
**Response:** channels + categories tree  

---

### 5.2 `POST /api/v1/servers/{serverId}/channels`

**Auth:** `MANAGE_CHANNELS`  

**Body:**
```json
{
  "name": "string 1-100",
  "type": "guild_text|guild_voice|guild_category|guild_announcement|guild_stage|guild_forum",
  "parent_id": "uuid|null",
  "topic": "string|null",
  "nsfw": false,
  "bitrate": 64000,
  "user_limit": 0,
  "rate_limit_per_user": 0,
  "position": 0
}
```

**Response `201`:** Channel  
**Errors:** `400`, `403`, `422` invalid parent type.

---

### 5.3 `GET /api/v1/channels/{channelId}`  
### 5.4 `PATCH /api/v1/channels/{channelId}`  
### 5.5 `DELETE /api/v1/channels/{channelId}` — soft/`deleted_at`  

**Auth:** view / manage channels respectively.

---

### 5.6 `PATCH /api/v1/servers/{serverId}/channels/positions`

**Body:** `{ "positions": [ { "id", "position", "parent_id?" } ] }`  
**Auth:** `MANAGE_CHANNELS`

---

### 5.7 Overwrites

#### `GET /api/v1/channels/{channelId}/permissions`  
#### `PUT /api/v1/channels/{channelId}/permissions/{targetType}/{targetId}`

**Body:** `{ "allow": "bigint-string", "deny": "bigint-string" }`  
**Auth:** `MANAGE_ROLES`  
**Errors:** `403` cannot set perms you lack.

#### `DELETE /api/v1/channels/{channelId}/permissions/{targetType}/{targetId}` → `204`

---

### 5.8 Forum tags

#### `GET /api/v1/channels/{channelId}/tags`  
#### `POST /api/v1/channels/{channelId}/tags` — `{ "name", "emoji?", "moderated?" }`  
#### `PATCH|DELETE /api/v1/channels/{channelId}/tags/{tagId}`  

**Auth:** view / `MANAGE_CHANNELS`

---

### 5.9 Threads

#### `GET /api/v1/channels/{channelId}/threads/active`  
#### `GET /api/v1/channels/{channelId}/threads/archived/public`  
#### `GET /api/v1/channels/{channelId}/threads/archived/private`  

**Query:** `before`, `limit`

#### `POST /api/v1/channels/{channelId}/threads`

**Body:**
```json
{
  "name": "string",
  "auto_archive_duration": 60|1440|4320|10080,
  "type": "public|private",
  "message": { "content": "string", "attachments?": [] },
  "applied_tags": ["uuid"]
}
```

**Auth:** `CREATE_PUBLIC_THREADS` / `CREATE_PRIVATE_THREADS` (+ `SEND_MESSAGES`)

#### `POST /api/v1/channels/{threadId}/thread-members/@me` — join  
#### `DELETE /api/v1/channels/{threadId}/thread-members/@me` — leave  
#### `GET /api/v1/channels/{threadId}/thread-members`  
#### `PATCH /api/v1/channels/{threadId}` — archive/lock/name (`MANAGE_THREADS`)

---

## 6. Messages (guild / threads)

### 6.1 `GET /api/v1/channels/{channelId}/messages`

**Auth:** `VIEW_CHANNEL` + `READ_MESSAGE_HISTORY`  

**Query:** `limit`, `before`, `after`, `around`  

**Response:** `{ "data": [Message], "pagination": {} }`  

**Errors:** `403`, `404`.

---

### 6.2 `POST /api/v1/channels/{channelId}/messages`

**Auth:** `SEND_MESSAGES` (thread: `SEND_MESSAGES_IN_THREADS`)  

**Body:**
```json
{
  "content": "string max 4000",
  "tts": false,
  "reply_to_id": "uuid|null",
  "attachment_media_ids": ["uuid"],
  "sticker_ids": ["uuid"],
  "embeds": [],
  "components": [],
  "poll": {
    "question": "string",
    "answers": [{ "text": "string", "emoji?": "string" }],
    "allow_multiselect": false,
    "duration_hours": 24
  },
  "flags": 0,
  "nonce": "string"
}
```

**Validation:** content or attachments/stickers/poll required; attachment ownership; slowmode; automod may reject.

**Response `201`:** Message  

**Errors:** `400`, `403`, `404`, `413`, `422` (timeout/automod), `429` slowmode/rate.

---

### 6.3 `GET /api/v1/channels/{channelId}/messages/{messageId}`  
### 6.4 `PATCH /api/v1/channels/{channelId}/messages/{messageId}`

**Auth:** author  
**Body:** `{ "content?", "attachments_to_keep?" }`  
**Response `200`:** Message (`edited_at` set)  
**Errors:** `403`, `404`, `400` empty.

---

### 6.5 `DELETE /api/v1/channels/{channelId}/messages/{messageId}`

**Auth:** author OR `MANAGE_MESSAGES`  
**Response `204`:** soft-delete  
**Errors:** `403`, `404`.

---

### 6.6 `POST /api/v1/channels/{channelId}/messages/bulk-delete`

**Auth:** `MANAGE_MESSAGES`  
**Body:** `{ "message_ids": ["uuid"] }` max 100, ≤14 days old  
**Response `204`**  
**Errors:** `400`, `403`.

---

### 6.7 Pins

#### `GET /api/v1/channels/{channelId}/pins`  
#### `PUT /api/v1/channels/{channelId}/pins/{messageId}` — `MANAGE_MESSAGES`  
#### `DELETE /api/v1/channels/{channelId}/pins/{messageId}`  

**Errors:** `400` pin cap; `403`.

---

### 6.8 Reactions

#### `PUT /api/v1/channels/{channelId}/messages/{messageId}/reactions/{emoji}/@me`

**Auth:** `ADD_REACTIONS` (+ external emoji perms)  
**Query/path emoji:** URL-encoded unicode or `name:id`  
**Body optional:** `{ "burst": false }`  

**Response `204`**

#### `DELETE /api/v1/channels/{channelId}/messages/{messageId}/reactions/{emoji}/@me` → `204`  
#### `DELETE /api/v1/channels/{channelId}/messages/{messageId}/reactions/{emoji}` — `MANAGE_MESSAGES` clear emoji  
#### `DELETE /api/v1/channels/{channelId}/messages/{messageId}/reactions` — clear all  
#### `GET /api/v1/channels/{channelId}/messages/{messageId}/reactions/{emoji}` — list users  

---

### 6.9 Bookmarks

#### `PUT /api/v1/users/me/bookmarks/{messageId}` → `204`  
#### `DELETE /api/v1/users/me/bookmarks/{messageId}` → `204`  
#### `GET /api/v1/users/me/bookmarks` — paginated  

---

### 6.10 Polls

#### `PUT /api/v1/channels/{channelId}/polls/{messageId}/answers/{answerId}/@me` — vote  
#### `DELETE /api/v1/channels/{channelId}/polls/{messageId}/answers/{answerId}/@me` — remove vote  
#### `GET /api/v1/channels/{channelId}/polls/{messageId}/answers/{answerId}/voters`  
#### `POST /api/v1/channels/{channelId}/polls/{messageId}/expire` — author/`MANAGE_MESSAGES`  

**Errors:** `410` expired; `403`.

---

## 7. Direct messages

### 7.1 `GET /api/v1/users/@me/dms`

**Response:** DM channel list with recipients + last message preview  

---

### 7.2 `POST /api/v1/users/@me/dms`

**Invokes RPC:** `create_dm`  

**Body:** `{ "recipient_id": "uuid" }`  
**Response `200|201`:** dm channel (idempotent for pair)  
**Errors:** `403` blocked; `404`.

---

### 7.3 `POST /api/v1/users/@me/group-dms`

**Body:** `{ "recipient_ids": ["uuid"], "name?": "string" }` min 2 others  
**Response `201`**  
**Errors:** `400`, `403` non-friends optional policy.

---

### 7.4 `GET /api/v1/dms/{dmId}`  
### 7.5 `PATCH /api/v1/dms/{dmId}` — group name/icon  
### 7.6 `POST /api/v1/dms/{dmId}/recipients/{userId}` — add  
### 7.7 `DELETE /api/v1/dms/{dmId}/recipients/{userId}` — remove/leave  
### 7.8 `POST /api/v1/dms/{dmId}/hide` — close from sidebar (`hidden=true`)  

---

### 7.9 DM messages

Mirror of guild message routes under:

- `GET|POST /api/v1/dms/{dmId}/messages`  
- `PATCH|DELETE /api/v1/dms/{dmId}/messages/{messageId}`  
- reaction routes analogously  

**Auth:** participant only  
**Errors:** `403`, `404`, `429`.

---

## 8. Invites

### 8.1 `GET /api/v1/servers/{serverId}/invites`

**Auth:** `MANAGE_SERVER` (or broader product policy)  

---

### 8.2 `POST /api/v1/channels/{channelId}/invites`

**Auth:** `CREATE_INSTANT_INVITE`  

**Body:**
```json
{
  "max_age": 86400,
  "max_uses": 0,
  "temporary": false,
  "unique": true
}
```

**Response `201`:** `{ "data": { "code": "string", "url": "https://…/invite/code" } }`

---

### 8.3 `GET /api/v1/invites/{code}`

**Auth:** Public or Session  
**Response:** preview (server name, icon, member counts, channel name) without joining  
**Errors:** `404`, `410` expired.

---

### 8.4 `POST /api/v1/invites/{code}/redeem`

**Auth:** Session  
**Invokes RPC:** `redeem_invite`  

**Body:** `{}`  
**Response `200`:** `{ "data": { "server_id", "channel_id" } }`  
**Errors:** `410` expired/max uses; `403` banned; `409` already member.

---

### 8.5 `DELETE /api/v1/invites/{code}`

**Auth:** creator OR `MANAGE_SERVER` → `204`

---

### 8.6 Vanity

#### `GET|PATCH /api/v1/servers/{serverId}/vanity-url`

**PATCH body:** `{ "code": "citext|null" }`  
**Auth:** owner + boost tier requirement  
**Errors:** `402`/`403` tier; `409` code taken.

---

## 9. Read state, mutes, inbox

### 9.1 `POST /api/v1/channels/{channelId}/read`

**Body:** `{ "message_id": "uuid" }`  
**Response `204`** — upserts `channel_read_states`

### 9.2 `POST /api/v1/dms/{dmId}/read` — same  

### 9.3 `GET /api/v1/users/@me/guild-settings/{serverId}`  
### 9.4 `PATCH /api/v1/users/@me/guild-settings/{serverId}`

**Body:** muted, notification_level, suppress_everyone, channel_overrides…

### 9.5 `PUT /api/v1/channels/{channelId}/mute`

**Body:** `{ "mute_config": { "selected_time_window": -1|minutes } }`  

### 9.6 `DELETE /api/v1/channels/{channelId}/mute` → `204`

### 9.7 Inbox

#### `GET /api/v1/users/@me/inbox?category=for_you|mentions|unreads`  
#### `POST /api/v1/users/@me/inbox/{itemId}/read`  
#### `POST /api/v1/users/@me/inbox/read-all`  

**Response:** inbox items  
**Errors:** `401`.

---

## 10. Presence & voice (metadata)

### 10.1 `POST /api/v1/presence/heartbeat`

**Auth:** Session  
**Body:**
```json
{
  "status": "online|idle|dnd|invisible",
  "activities": [],
  "client_status": { "desktop": "online" }
}
```

**Response `204`** (throttled server-side; prefer Realtime Presence for live)  
**Errors:** `429`.

---

### 10.2 `PUT /api/v1/servers/{serverId}/voice-state/@me`

**Body:**
```json
{
  "channel_id": "uuid|null",
  "self_mute": false,
  "self_deaf": false,
  "self_stream": false,
  "self_video": false,
  "request_to_speak": false
}
```

**Auth:** `CONNECT` when joining; null channel_id = disconnect  
**Response `200`:** voice_state  
**Errors:** `403`, `404`, `422` user limit / stage rules.

---

### 10.3 `PATCH /api/v1/servers/{serverId}/voice-state/{userId}`

**Auth:** `MUTE_MEMBERS` / `DEAFEN_MEMBERS` / `MOVE_MEMBERS`  
**Body:** `{ "mute?", "deaf?", "channel_id?", "suppress?" }`  

---

### 10.4 Stage instances

#### `POST /api/v1/channels/{channelId}/stage-instances` — `{ "topic", "privacy_level?" }`  
#### `PATCH /api/v1/stage-instances/{channelId}`  
#### `DELETE /api/v1/stage-instances/{channelId}`  

**Auth:** stage channel + manage permissions  

---

## 11. Uploads & media

### 11.1 `POST /api/v1/uploads/sign`

**Auth:** Session  

**Body:**
```json
{
  "purpose": "avatar|banner|server_icon|attachment|emoji|sticker|sound|event_cover|widget",
  "filename": "string",
  "content_type": "mime",
  "size_bytes": 1,
  "server_id": "uuid|null",
  "channel_id": "uuid|null"
}
```

**Validation:** MIME allow-list per purpose; size caps; server/channel membership when required.

**Response `200`:**
```json
{
  "data": {
    "media_id": "uuid",
    "bucket": "string",
    "path": "string",
    "upload_url": "string",
    "token": "string",
    "expires_at": "iso"
  }
}
```

Client then `PUT` bytes to Storage (`upload_url`) — **not** this API.

**Errors:** `400`, `403`, `413`, `415`, `429`.

---

### 11.2 `POST /api/v1/uploads/{mediaId}/complete`

**Auth:** Session + owner  
**Purpose:** Mark `media_objects.status=ready` after verify (size/magic bytes via Storage metadata).  
**Response `200`:** media object  
**Errors:** `409` not uploaded; `422` validation failed → `rejected`.

---

### 11.3 `DELETE /api/v1/uploads/{mediaId}`

**Auth:** owner (or admin)  
**Response `204`** — deletes Storage object + row if unreferenced  
**Errors:** `409` still attached; `403`.

---

### 11.4 `POST /api/v1/uploads/{mediaId}/signed-download`

**Auth:** Session + ACL via message/channel visibility  
**Body:** `{ "expires_in": 60 }` max 3600  
**Response:** `{ "data": { "url": "string", "expires_at": "iso" } }`  
**Errors:** `403`, `404`.

---

## 12. Search

### 12.1 `GET /api/v1/search/messages`

**Auth:** Session  

**Query:**
```
q=string (1-128)
server_id?=uuid
channel_id?=uuid
author_id?=uuid
mentions_user_id?=uuid
has=link|embed|file|image|video|sound|sticker
before?=iso
after?=iso
limit?=25
cursor?=
```

**Response:** messages + channel/server snippets (only permitted channels)  
**Errors:** `400` empty q; `403`.

---

### 12.2 `GET /api/v1/search/users?q=`

**Auth:** Session  
**Purpose:** friend add / mention autocomplete (respects block + friends-only settings).  

---

### 12.3 `GET /api/v1/search/channels?server_id=&q=`

**Auth:** Member — browse channels  

---

### 12.4 `GET /api/v1/search/quick-switcher?q=`

**Auth:** Session  
**Response:** mixed servers, channels, DMs, users  

---

## 13. Expressions

### 13.1 Emoji

#### `GET /api/v1/servers/{serverId}/emojis`  
#### `POST /api/v1/servers/{serverId}/emojis` — `{ "name", "media_id", "role_ids?" }`  
#### `PATCH|DELETE /api/v1/servers/{serverId}/emojis/{emojiId}`  

**Auth:** manage/create expressions  

---

### 13.2 Stickers

#### `GET /api/v1/servers/{serverId}/stickers`  
#### `POST /api/v1/servers/{serverId}/stickers` — `{ "name", "tags", "description?", "media_id", "format_type" }`  
#### `PATCH|DELETE .../stickers/{stickerId}`  
#### `GET /api/v1/sticker-packs` — official packs  

---

### 13.3 Soundboard

#### `GET /api/v1/servers/{serverId}/soundboard-sounds`  
#### `POST /api/v1/servers/{serverId}/soundboard-sounds` — `{ "name", "media_id", "volume", "emoji?" }`  
#### `PATCH|DELETE .../soundboard-sounds/{soundId}`  
#### `POST /api/v1/channels/{channelId}/soundboard-sounds/{soundId}/send` — voice channel play signal  

**Auth:** `USE_SOUNDBOARD` / manage expressions  
**Errors:** `403`, `404`, `422` not in voice.

---

## 14. Scheduled events

#### `GET /api/v1/servers/{serverId}/scheduled-events?with_user_count=true`  
#### `POST /api/v1/servers/{serverId}/scheduled-events`

**Body:**
```json
{
  "name": "string",
  "description?": "string",
  "image_media_id?": "uuid",
  "scheduled_start_time": "iso",
  "scheduled_end_time?": "iso",
  "privacy_level": 2,
  "entity_type": "stage|voice|external",
  "channel_id?": "uuid",
  "entity_metadata?": { "location?": "string" }
}
```

#### `GET|PATCH|DELETE /api/v1/servers/{serverId}/scheduled-events/{eventId}`  
#### `GET /api/v1/servers/{serverId}/scheduled-events/{eventId}/users`  
#### `PUT /api/v1/servers/{serverId}/scheduled-events/{eventId}/users/@me` — interest  
#### `DELETE /api/v1/servers/{serverId}/scheduled-events/{eventId}/users/@me`  

**Auth:** members read; `CREATE_EVENTS`/`MANAGE_EVENTS` write  
**Errors:** `400` time order; `403`; `409` capacity.

---

## 15. Moderation, AutoMod, reports, audit

### 15.1 Cases

#### `GET /api/v1/servers/{serverId}/moderation/cases`  
#### `POST /api/v1/servers/{serverId}/moderation/cases`

**Body:**
```json
{
  "target_user_id": "uuid",
  "action": "warn|timeout|kick|ban|unban|note",
  "reason?": "string",
  "duration_seconds?": 60,
  "delete_message_seconds?": 0
}
```

**Response `201`:** case (side effects applied transactionally)  
**Errors:** `403` hierarchy; `422`.

---

### 15.2 AutoMod

#### `GET|POST /api/v1/servers/{serverId}/automod/rules`  
#### `PATCH|DELETE /api/v1/servers/{serverId}/automod/rules/{ruleId}`  
#### `GET /api/v1/servers/{serverId}/automod/actions` — log  

**Auth:** `MANAGE_SERVER`

---

### 15.3 Reports

#### `POST /api/v1/reports`

**Body:**
```json
{
  "reason": "string",
  "message_id?": "uuid",
  "channel_id?": "uuid",
  "server_id?": "uuid",
  "reported_user_id?": "uuid"
}
```

**Auth:** Session  
**Response `201`**  
**Errors:** `400` need a target.

#### Staff-only (flags / service):  
`GET|PATCH /api/v1/admin/reports/{reportId}` — not general client.

---

### 15.4 Audit log

#### `GET /api/v1/servers/{serverId}/audit-log`

**Query:** `action_type`, `user_id`, `before`, `limit`  
**Auth:** `VIEW_AUDIT_LOG`  
**Response:** entries  

---

## 16. Webhooks & applications

### 16.1 Webhooks

#### `GET /api/v1/channels/{channelId}/webhooks` — `MANAGE_WEBHOOKS`  
#### `POST /api/v1/channels/{channelId}/webhooks` — `{ "name", "avatar_media_id?" }`  
#### `PATCH|DELETE /api/v1/webhooks/{webhookId}`  
#### `GET /api/v1/servers/{serverId}/webhooks`

**Response never includes raw token after create once** (create returns `token` single-time).

#### `POST /api/v1/webhooks/{webhookId}/{token}`

**Auth:** Webhook token (not user session)  
**Body:** Discord-compatible execute payload `{ "content?", "embeds?", "username?", "avatar_url?" }`  
**Response `204` or message  
**Errors:** `401` bad token; `404`; `429`.

---

### 16.2 Integrations

#### `GET /api/v1/servers/{serverId}/integrations`  
#### `DELETE /api/v1/servers/{serverId}/integrations/{integrationId}`  

**Auth:** `MANAGE_SERVER`

---

### 16.3 Applications (bot owners)

#### `GET /api/v1/applications/@me`  
#### `POST /api/v1/applications` — `{ "name" }`  
#### `PATCH /api/v1/applications/{appId}`  
#### `GET|PUT /api/v1/applications/{appId}/commands` — slash command bulk overwrite  
#### `PUT /api/v1/servers/{serverId}/applications/{appId}/commands` — guild commands  

**Auth:** app owner; bot install flows separate OAuth.

---

## 17. Discover

### 17.1 `GET /api/v1/discover/categories` — Public/Session  

### 17.2 `GET /api/v1/discover/servers`

**Query:** `q`, `category_id`, `limit`, `cursor`  
**Response:** public discoverable servers  

### 17.3 `PUT /api/v1/servers/{serverId}/discover`

**Auth:** `MANAGE_SERVER`  
**Body:** `{ "enabled": true, "category_ids": [], "keywords": [] }`  
**Errors:** `403` requirements (member count, rules channel, etc.).

---

## 18. Billing, shop, quests (stubs)

### 18.1 `GET /api/v1/store/products` — Public/Session  
### 18.2 `GET /api/v1/users/@me/entitlements` — Session  
### 18.3 `GET /api/v1/users/@me/inventory`  
### 18.4 `POST /api/v1/users/@me/inventory/{itemId}/equip`  
### 18.5 `GET /api/v1/users/@me/subscriptions`  
### 18.6 `POST /api/v1/billing/checkout`

**Body:** `{ "sku": "string", "success_url", "cancel_url" }`  
**Response:** `{ "data": { "checkout_url": "string" } }`  
**Auth:** Session  
**Errors:** `400`, `502` stripe.

### 18.7 `POST /api/v1/webhooks/stripe`

**Auth:** Stripe signature header  
**Body:** raw Stripe event  
**Response `200`:** `{ "received": true }`  
**Errors:** `400` bad signature.

### 18.8 Quests

#### `GET /api/v1/quests`  
#### `GET /api/v1/users/@me/quests`  
#### `POST /api/v1/users/@me/quests/{questId}/accept`  
#### `POST /api/v1/users/@me/quests/{questId}/progress` — `{ "delta": 1 }` (or server-authoritative only)

---

## 19. Health & ops

### 19.1 `GET /api/v1/health`

**Auth:** Public  
**Response `200`:** `{ "data": { "ok": true, "version": "string", "time": "iso" } }`

### 19.2 `GET /api/v1/ready`

**Auth:** Public  
**Checks:** DB ping (user-scoped or lightweight)  
**Response `200`/`503`**

---

## 20. Resource schemas (reference)

### `Message`

```json
{
  "id": "uuid",
  "channel_id": "uuid",
  "author": { "$ref": "Profile" },
  "type": "default",
  "content": "string",
  "timestamp": "iso",
  "edited_timestamp": "iso|null",
  "tts": false,
  "mention_everyone": false,
  "mentions": [],
  "mention_roles": [],
  "attachments": [],
  "embeds": [],
  "reactions": [{ "emoji": "🔥", "count": 2, "me": true }],
  "pinned": false,
  "webhook_id": null,
  "message_reference": { "message_id": "uuid" },
  "flags": 0,
  "thread": null,
  "sticker_items": [],
  "components": [],
  "poll": null
}
```

### `Channel`

```json
{
  "id": "uuid",
  "type": "guild_text",
  "server_id": "uuid",
  "name": "general",
  "topic": null,
  "position": 0,
  "parent_id": null,
  "nsfw": false,
  "rate_limit_per_user": 0,
  "last_message_id": null,
  "permission_overwrites": []
}
```

---

## 21. Endpoint index (quick list)

| Method | Route | Auth |
|--------|-------|------|
| POST | `/auth/register` | Public |
| POST | `/auth/login` | Public |
| POST | `/auth/logout` | Session |
| GET | `/auth/session` | Session/Public |
| GET | `/auth/callback` | Public |
| POST | `/auth/oauth/{provider}/start` | Public |
| POST | `/auth/password/forgot` | Public |
| POST | `/auth/password/reset` | Public |
| GET/PATCH | `/users/me` | Session |
| PATCH | `/users/me/username` | Session |
| PUT | `/users/me/settings` | Session |
| PATCH | `/users/me/status` | Session |
| GET | `/users/{userId}` | Session |
| GET | `/users/{userId}/profile` | Session |
| CRUD | `/users/me/widgets` | Session |
| CRUD | `/users/me/connections` | Session |
| CRUD | `/users/me/devices` | Session |
| GET/DELETE | `/users/me/authorized-apps` | Session |
| GET | `/friends` | Session |
| POST | `/friends/requests` | Session |
| POST | `/friends/requests/{id}/accept\|reject` | Session |
| DELETE | `/friends/{userId}` | Session |
| POST/DELETE | `/users/{userId}/block` | Session |
| GET/POST | `/servers` | Session |
| GET/PATCH/DELETE | `/servers/{serverId}` | Session+ACL |
| POST | `/servers/{serverId}/transfer\|leave` | Session+ACL |
| * | `/servers/{serverId}/members…` | Session+ACL |
| * | `/servers/{serverId}/roles…` | Session+ACL |
| * | `/servers/{serverId}/bans…` | Session+ACL |
| * | welcome-screen, onboarding, boosts, templates, vanity, discover | Session+ACL |
| * | `/servers/{serverId}/channels…` | Session+ACL |
| * | `/channels/{channelId}…` | Session+ACL |
| * | permissions, tags, threads, messages, pins, reactions, polls | Session+ACL |
| * | `/users/@me/dms`, `/dms/{dmId}…` | Session |
| * | `/invites…` | Public/Session |
| * | read, mute, guild-settings, inbox | Session |
| * | presence, voice-state, stage-instances | Session+ACL |
| * | `/uploads…` | Session |
| * | `/search…` | Session |
| * | emojis, stickers, soundboard | Session+ACL |
| * | scheduled-events | Session+ACL |
| * | moderation, automod, reports, audit-log | Session+ACL |
| * | webhooks, integrations, applications | Session/Token |
| * | discover | Public/Session |
| * | store, entitlements, inventory, billing, quests | Session/Public |
| POST | `/webhooks/stripe` | Signature |
| GET | `/health`, `/ready` | Public |

---

## 22. Mapping to Supabase (implementation notes — not code)

| API concern | Supabase mechanism |
|-------------|-------------------|
| Session cookies | `@supabase/ssr` in Route Handlers |
| Register/login | `auth.signUp` / `signInWithPassword` |
| Authorization | RLS using `(select auth.uid())`; never `user_metadata` |
| Atomic join/create | `SECURITY DEFINER` RPCs in private schema + explicit `auth.uid()` checks |
| Uploads | Storage signed upload + `media_objects` row |
| Realtime | Client subscribes separately; REST remains source for history |
| Stripe | service_role **only** inside webhook handler |
| Grant Data API | If using PostgREST directly later, `GRANT` + RLS required (see Supabase skill) |

---

## 23. Rate limits (default budgets)

| Class | Budget |
|-------|--------|
| Auth login/register | 5 / 10 min / IP |
| Message create | 5 / 5 s / channel (plus slowmode) |
| Invite redeem | 10 / min / user |
| Upload sign | 30 / min / user |
| Search | 20 / min / user |
| Presence heartbeat | 6 / min / user |

Return `429` with `Retry-After`.

---

**Document end.** Implement behind feature flags following DATABASE waves (W1→W7); do not expose admin/service routes to the browser.
