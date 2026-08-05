# Complete PostgreSQL / Supabase Database Design

**Product:** Discord-class chat platform  
**Engine:** PostgreSQL 15+ (Supabase)  
**Companion:** [`docs/ARCHITECTURE.md`](./ARCHITECTURE.md)  
**Status:** Design specification only — **no migrations in this document**

This schema targets **maximum product surface** (servers, DMs, roles, threads, forums, emoji/stickers/soundboard, events, moderation, webhooks, billing stubs, discover, etc.). Implement in **phased migrations** later; do not enable every table on day one.

---

## 1. Design conventions

| Concern | Rule |
|---------|------|
| Primary keys | `uuid` via `gen_random_uuid()` (pgcrypto / `extensions`) |
| Time | `timestamptz` always; app stores UTC |
| Soft delete | Prefer `deleted_at` on user-generated content; hard-delete memberships/invites |
| Case-insensitive handles | `citext` for `username`, invite `code` (where useful) |
| Money | `numeric(12,2)` + `currency char(3)` for billing stubs |
| Permissions | `bigint` bitfields (Discord-compatible mental model) |
| JSON | `jsonb` for settings blobs, embed payloads, automod rules, component trees |
| Auth root | `auth.users.id` → `profiles.id` `ON DELETE CASCADE` |
| Schema | Application tables in `public`; Storage uses `storage.objects` |
| RLS | **Enabled on every user-facing table**; default deny |
| Realtime | Publish only tables that clients subscribe to; prefer narrow filters |

### Required extensions

- `pgcrypto` — UUIDs  
- `citext` — usernames  
- `pg_trgm` — fuzzy search on names  
- `unaccent` — optional search normalization  

### Naming

- Tables: plural `snake_case`  
- FK columns: `{entity}_id`  
- Join tables: `{left}_{right}` or clear domain names (`server_member_roles`)  
- Enums: PostgreSQL `CREATE TYPE` preferred over free-text where cardinality is small  

---

## 2. Enumerations

```text
user_status            = online | idle | dnd | invisible
friendship_status       = pending | accepted | blocked
channel_type            = guild_text | guild_voice | guild_category | guild_announcement
                          | guild_stage | guild_forum | dm | group_dm
overwrite_target_type   = role | member
message_type            = default | reply | system | channel_pin | thread_starter
                          | user_join | boost | poll | interaction
invite_target_type      = stream | embedded_application | none
moderation_action       = warn | timeout | kick | ban | unban | note
automod_event_type      = message_send | member_update
scheduled_event_status  = scheduled | active | completed | canceled
scheduled_event_entity  = stage | voice | external
webhook_type            = incoming | channel_follower | application
subscription_status     = active | canceled | past_due | trialing | incomplete
report_status           = open | reviewing | resolved | dismissed
notification_level      = all | mentions | nothing
mute_duration           = always | timed
poll_layout             = default
```

Bitfield permission constants (store as documentation + shared TS enum; DB stores raw `bigint`):

```text
CREATE_INSTANT_INVITE=1<<0, KICK_MEMBERS=1<<1, BAN_MEMBERS=1<<2,
ADMINISTRATOR=1<<3, MANAGE_CHANNELS=1<<4, MANAGE_SERVER=1<<5,
ADD_REACTIONS=1<<6, VIEW_AUDIT_LOG=1<<7, PRIORITY_SPEAKER=1<<8,
STREAM=1<<9, VIEW_CHANNEL=1<<10, SEND_MESSAGES=1<<11,
SEND_TTS=1<<12, MANAGE_MESSAGES=1<<13, EMBED_LINKS=1<<14,
ATTACH_FILES=1<<15, READ_MESSAGE_HISTORY=1<<16, MENTION_EVERYONE=1<<17,
USE_EXTERNAL_EMOJIS=1<<18, VIEW_SERVER_INSIGHTS=1<<19, CONNECT=1<<20,
SPEAK=1<<21, MUTE_MEMBERS=1<<22, DEAFEN_MEMBERS=1<<23,
MOVE_MEMBERS=1<<24, USE_VAD=1<<25, CHANGE_NICKNAME=1<<26,
MANAGE_NICKNAMES=1<<27, MANAGE_ROLES=1<<28, MANAGE_WEBHOOKS=1<<29,
MANAGE_EXPRESSIONS=1<<30, USE_APPLICATION_COMMANDS=1<<31,
REQUEST_TO_SPEAK=1<<32, MANAGE_EVENTS=1<<33, MANAGE_THREADS=1<<34,
CREATE_PUBLIC_THREADS=1<<35, CREATE_PRIVATE_THREADS=1<<36,
USE_EXTERNAL_STICKERS=1<<37, SEND_MESSAGES_IN_THREADS=1<<38,
USE_EMBEDDED_ACTIVITIES=1<<39, MODERATE_MEMBERS=1<<40,
VIEW_CREATOR_MONETIZATION=1<<41, USE_SOUNDBOARD=1<<42,
CREATE_EXPRESSIONS=1<<43, CREATE_EVENTS=1<<44,
USE_EXTERNAL_SOUNDS=1<<45, SEND_VOICE_MESSAGES=1<<46,
SEND_POLLS=1<<49, USE_EXTERNAL_APPS=1<<50
```

---

## 3. Helper functions (permission & membership)

These are **SECURITY DEFINER** helpers used inside RLS. Exact SQL is for implementers later.

| Function | Returns | Purpose |
|----------|---------|---------|
| `auth_uid()` | `uuid` | Wrapper around `auth.uid()` |
| `is_server_member(server_id, user_id default auth.uid())` | `boolean` | Membership check |
| `is_server_owner(server_id, user_id)` | `boolean` | `servers.owner_id` |
| `member_base_permissions(server_id, user_id)` | `bigint` | OR of member roles + @everyone |
| `channel_permissions(channel_id, user_id)` | `bigint` | Apply overwrites (deny/allow) |
| `has_perm(channel_id, user_id, bit)` | `boolean` | Administrator short-circuit + bit test |
| `has_server_perm(server_id, user_id, bit)` | `boolean` | Guild-scoped actions |
| `is_dm_participant(dm_channel_id, user_id)` | `boolean` | DM ACL |
| `can_view_message(message_id, user_id)` | `boolean` | Channel/DM + history + soft-delete rules |
| `friends_with(a, b)` | `boolean` | Accepted friendship |
| `blocked_either(a, b)` | `boolean` | Block edge exists |

**Overwrite resolution order** (must match Discord semantics):

1. Owner → all bits  
2. Any role with `ADMINISTRATOR` → all bits  
3. Start from `@everyone` permissions  
4. OR remaining member roles  
5. Apply channel overwrites for `@everyone` role  
6. Apply channel overwrites for other roles (deny then allow aggregation)  
7. Apply member-specific overwrite  

---

## 4. Entity relationship overview

```mermaid
erDiagram
  auth_users ||--|| profiles : id
  profiles ||--|| user_settings : has
  profiles ||--o{ server_members : joins
  servers ||--o{ server_members : has
  servers ||--o{ server_roles : defines
  servers ||--o{ channels : contains
  channels ||--o{ messages : hosts
  messages ||--o{ message_attachments : has
  messages ||--o{ message_reactions : has
  profiles ||--o{ dm_participants : in
  dm_channels ||--o{ dm_messages : hosts
  servers ||--o{ invites : issues
  servers ||--o{ bans : enforces
  servers ||--o{ audit_log_entries : records
  channels ||--o{ threads : spawns
  servers ||--o{ scheduled_events : plans
  servers ||--o{ custom_emojis : owns
```

---

## 5. Tables (complete catalog)

Cascading rules are written as **FK ON DELETE** behavior.

Legend: **PK**, **UQ**, **FK→**, **IDX** described in §6.

---

### 5.1 Identity & account

#### `profiles`

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| id | uuid | **PK**, **FK→** `auth.users(id)` **CASCADE** | Same id as auth user |
| username | citext | **UQ NOT NULL** | Global handle |
| display_name | text | NOT NULL | |
| discriminator | char(4) | NULL | Legacy; optional |
| avatar_path | text | | Storage path in `avatars` |
| banner_path | text | | |
| bio | text | | Max enforced in app (~190) |
| pronouns | text | | |
| accent_color | text | | Hex |
| flags | bigint | NOT NULL DEFAULT 0 | Staff/system bits |
| premium_type | smallint | NOT NULL DEFAULT 0 | 0 none, 1 classic, 2 nitro, … |
| premium_since | timestamptz | | |
| status | user_status | NOT NULL DEFAULT `'invisible'` | Durable preference |
| custom_status | text | | |
| custom_status_emoji | text | | |
| custom_status_expires_at | timestamptz | | |
| locale | text | NOT NULL DEFAULT `'en-US'` | |
| email_notifications | boolean | NOT NULL DEFAULT true | |
| mfa_enabled_cache | boolean | NOT NULL DEFAULT false | Mirror of auth |
| created_at | timestamptz | NOT NULL DEFAULT now() | |
| updated_at | timestamptz | NOT NULL DEFAULT now() | |
| deleted_at | timestamptz | | Account deletion tombstone |

#### `user_settings`

| Column | Type | Constraints |
|--------|------|-------------|
| user_id | uuid | **PK FK→** `profiles(id)` **CASCADE** |
| theme | text | NOT NULL DEFAULT `'dark'` |
| theme_colors | jsonb | NOT NULL DEFAULT `'{}'` |
| message_display | text | NOT NULL DEFAULT `'cozy'` |
| ui_density | text | NOT NULL DEFAULT `'default'` |
| locale | text | NOT NULL DEFAULT `'en-US'` |
| timezone | text | |
| accessibility | jsonb | NOT NULL DEFAULT `'{}'` |
| appearance | jsonb | NOT NULL DEFAULT `'{}'` |
| text_and_images | jsonb | NOT NULL DEFAULT `'{}'` |
| notifications | jsonb | NOT NULL DEFAULT `'{}'` |
| keybinds | jsonb | NOT NULL DEFAULT `'{}'` |
| privacy | jsonb | NOT NULL DEFAULT `'{}'` |
| voice_and_video | jsonb | NOT NULL DEFAULT `'{}'` |
| streamer_mode | jsonb | NOT NULL DEFAULT `'{}'` |
| advanced | jsonb | NOT NULL DEFAULT `'{}'` |
| updated_at | timestamptz | NOT NULL DEFAULT now() |

#### `user_connections`

Linked accounts (Spotify, GitHub, etc.).

| Column | Type | Constraints |
|--------|------|-------------|
| id | uuid | **PK** |
| user_id | uuid | **FK→** `profiles` **CASCADE** |
| type | text | NOT NULL |
| name | text | NOT NULL |
| external_id | text | NOT NULL |
| verified | boolean | NOT NULL DEFAULT false |
| visibility | smallint | NOT NULL DEFAULT 1 |
| metadata | jsonb | NOT NULL DEFAULT `'{}'` |
| created_at | timestamptz | NOT NULL DEFAULT now() |
| | | **UQ** `(user_id, type, external_id)` |

#### `user_notes`

Private notes about other users.

| Column | Type | Constraints |
|--------|------|-------------|
| author_id | uuid | **FK→** `profiles` **CASCADE** |
| target_id | uuid | **FK→** `profiles` **CASCADE** |
| note | text | NOT NULL DEFAULT `''` |
| updated_at | timestamptz | NOT NULL DEFAULT now() |
| | | **PK** `(author_id, target_id)` |

#### `user_devices`

| Column | Type | Constraints |
|--------|------|-------------|
| id | uuid | **PK** |
| user_id | uuid | **FK→** `profiles` **CASCADE** |
| device_name | text | |
| platform | text | |
| push_token | text | |
| last_seen_at | timestamptz | NOT NULL DEFAULT now() |
| created_at | timestamptz | NOT NULL DEFAULT now() |

#### `oauth_authorized_apps`

| Column | Type | Constraints |
|--------|------|-------------|
| id | uuid | **PK** |
| user_id | uuid | **FK→** `profiles` **CASCADE** |
| application_id | uuid | **FK→** `applications(id)` **CASCADE** |
| scopes | text[] | NOT NULL |
| created_at | timestamptz | NOT NULL DEFAULT now() |
| | | **UQ** `(user_id, application_id)` |

---

### 5.2 Social graph

#### `friendships`

Canonical unordered pair: `user_a < user_b`.

| Column | Type | Constraints |
|--------|------|-------------|
| id | uuid | **PK** |
| user_a | uuid | **FK→** `profiles` **CASCADE** |
| user_b | uuid | **FK→** `profiles` **CASCADE** |
| status | friendship_status | NOT NULL |
| requested_by | uuid | **FK→** `profiles` **CASCADE** |
| created_at | timestamptz | NOT NULL DEFAULT now() |
| updated_at | timestamptz | NOT NULL DEFAULT now() |
| | | **UQ** `(user_a, user_b)` |
| | | **CHECK** `user_a < user_b` |
| | | **CHECK** `requested_by IN (user_a, user_b)` |

> Blocks: use `status = blocked` with `requested_by` = blocker. Optionally split to `user_blocks` if you need asymmetric block without friendship row — **recommended extra table**:

#### `user_blocks`

| Column | Type | Constraints |
|--------|------|-------------|
| blocker_id | uuid | **FK→** `profiles` **CASCADE** |
| blocked_id | uuid | **FK→** `profiles` **CASCADE** |
| created_at | timestamptz | NOT NULL DEFAULT now() |
| reason | text | |
| | | **PK** `(blocker_id, blocked_id)` |
| | | **CHECK** `blocker_id <> blocked_id` |

---

### 5.3 Servers (guilds)

#### `servers`

| Column | Type | Constraints |
|--------|------|-------------|
| id | uuid | **PK** |
| name | text | NOT NULL |
| description | text | |
| icon_path | text | |
| banner_path | text | |
| splash_path | text | |
| discovery_splash_path | text | |
| owner_id | uuid | **FK→** `profiles` **RESTRICT** | Prevent orphaned owner without transfer |
| afk_channel_id | uuid | **FK→** `channels` **SET NULL** (deferred FK) |
| afk_timeout | int | NOT NULL DEFAULT 300 |
| system_channel_id | uuid | **FK→** `channels` **SET NULL** |
| system_channel_flags | int | NOT NULL DEFAULT 0 |
| rules_channel_id | uuid | **FK→** `channels` **SET NULL** |
| public_updates_channel_id | uuid | **FK→** `channels` **SET NULL** |
| verification_level | smallint | NOT NULL DEFAULT 0 |
| default_message_notifications | smallint | NOT NULL DEFAULT 0 |
| explicit_content_filter | smallint | NOT NULL DEFAULT 0 |
| mfa_level | smallint | NOT NULL DEFAULT 0 |
| nsfw_level | smallint | NOT NULL DEFAULT 0 |
| premium_tier | smallint | NOT NULL DEFAULT 0 |
| premium_subscription_count | int | NOT NULL DEFAULT 0 |
| preferred_locale | text | NOT NULL DEFAULT `'en-US'` |
| features | text[] | NOT NULL DEFAULT `'{}'` |
| max_members | int | |
| max_presences | int | |
| approximate_member_count | int | | Cached |
| approximate_presence_count | int | | Cached |
| vanity_code | citext | **UQ** NULL |
| is_discoverable | boolean | NOT NULL DEFAULT false |
| discovery_enabled | boolean | NOT NULL DEFAULT false |
| widget_enabled | boolean | NOT NULL DEFAULT false |
| widget_channel_id | uuid | **FK→** `channels` **SET NULL** |
| safety_alerts_channel_id | uuid | **FK→** `channels` **SET NULL** |
| created_at | timestamptz | NOT NULL DEFAULT now() |
| updated_at | timestamptz | NOT NULL DEFAULT now() |
| deleted_at | timestamptz | |

> Circular FKs to `channels`: add channels first without those FKs, then `ALTER TABLE` add deferred constraints, or use nullable refs without FK initially then attach.

#### `server_roles`

| Column | Type | Constraints |
|--------|------|-------------|
| id | uuid | **PK** |
| server_id | uuid | **FK→** `servers` **CASCADE** |
| name | text | NOT NULL |
| color | int | NOT NULL DEFAULT 0 |
| hoist | boolean | NOT NULL DEFAULT false |
| icon_path | text | |
| unicode_emoji | text | |
| position | int | NOT NULL DEFAULT 0 |
| permissions | bigint | NOT NULL DEFAULT 0 |
| managed | boolean | NOT NULL DEFAULT false |
| mentionable | boolean | NOT NULL DEFAULT false |
| is_everyone | boolean | NOT NULL DEFAULT false |
| created_at | timestamptz | NOT NULL DEFAULT now() |
| | | **UQ** `(server_id, name)` |
| | | Partial **UQ** `(server_id) WHERE is_everyone` |

#### `server_members`

| Column | Type | Constraints |
|--------|------|-------------|
| server_id | uuid | **FK→** `servers` **CASCADE** |
| user_id | uuid | **FK→** `profiles` **CASCADE** |
| nickname | text | |
| avatar_path | text | | Per-server avatar |
| banner_path | text | | Per-server banner |
| bio | text | | Per-server about |
| accent_color | text | |
| joined_at | timestamptz | NOT NULL DEFAULT now() |
| premium_since | timestamptz | | Boosting since |
| deaf | boolean | NOT NULL DEFAULT false | Server deafen |
| mute | boolean | NOT NULL DEFAULT false | Server mute |
| flags | int | NOT NULL DEFAULT 0 |
| communication_disabled_until | timestamptz | | Timeout |
| pending | boolean | NOT NULL DEFAULT false | Membership screening |
| | | **PK** `(server_id, user_id)` |

#### `server_member_roles`

| Column | Type | Constraints |
|--------|------|-------------|
| server_id | uuid | NOT NULL |
| user_id | uuid | NOT NULL |
| role_id | uuid | **FK→** `server_roles` **CASCADE** |
| | | **PK** `(server_id, user_id, role_id)` |
| | | **FK** `(server_id, user_id)` → `server_members` **CASCADE** |
| | | **CHECK** role.server_id matches (enforce via trigger) |

#### `server_bans`

| Column | Type | Constraints |
|--------|------|-------------|
| server_id | uuid | **FK→** `servers` **CASCADE** |
| user_id | uuid | **FK→** `profiles` **CASCADE** |
| reason | text | |
| banned_by | uuid | **FK→** `profiles` **SET NULL** |
| created_at | timestamptz | NOT NULL DEFAULT now() |
| | | **PK** `(server_id, user_id)` |

#### `server_welcome_screen`

| Column | Type | Constraints |
|--------|------|-------------|
| server_id | uuid | **PK FK→** `servers` **CASCADE** |
| description | text | |
| enabled | boolean | NOT NULL DEFAULT false |
| welcome_channels | jsonb | NOT NULL DEFAULT `'[]'` |

#### `server_onboarding`

| Column | Type | Constraints |
|--------|------|-------------|
| server_id | uuid | **PK FK→** `servers` **CASCADE** |
| enabled | boolean | NOT NULL DEFAULT false |
| mode | smallint | NOT NULL DEFAULT 0 |
| prompts | jsonb | NOT NULL DEFAULT `'[]'` |
| default_channel_ids | uuid[] | NOT NULL DEFAULT `'{}'` |

#### `server_templates`

| Column | Type | Constraints |
|--------|------|-------------|
| code | text | **PK** |
| name | text | NOT NULL |
| description | text | |
| source_server_id | uuid | **FK→** `servers` **SET NULL** |
| creator_id | uuid | **FK→** `profiles` **SET NULL** |
| serialized_snapshot | jsonb | NOT NULL |
| usage_count | int | NOT NULL DEFAULT 0 |
| created_at | timestamptz | NOT NULL DEFAULT now() |
| updated_at | timestamptz | NOT NULL DEFAULT now() |

#### `server_features_catalog` (optional reference)

Static list of feature flags; or keep as `text[]` only on `servers`.

#### `server_boosts`

| Column | Type | Constraints |
|--------|------|-------------|
| id | uuid | **PK** |
| server_id | uuid | **FK→** `servers` **CASCADE** |
| user_id | uuid | **FK→** `profiles` **CASCADE** |
| ended_at | timestamptz | |
| created_at | timestamptz | NOT NULL DEFAULT now() |

---

### 5.4 Channels, overwrites, threads

#### `channels`

| Column | Type | Constraints |
|--------|------|-------------|
| id | uuid | **PK** |
| server_id | uuid | **FK→** `servers` **CASCADE** NULL | NULL for pure DM rows if unified |
| type | channel_type | NOT NULL |
| name | text | | Required for guild channels |
| topic | text | |
| position | int | NOT NULL DEFAULT 0 |
| parent_id | uuid | **FK→** `channels(id)` **SET NULL** | Category |
| nsfw | boolean | NOT NULL DEFAULT false |
| rate_limit_per_user | int | NOT NULL DEFAULT 0 |
| bitrate | int | | Voice |
| user_limit | int | | Voice |
| rtc_region | text | |
| video_quality_mode | smallint | |
| default_auto_archive_duration | int | |
| default_reaction_emoji | text | | Forum |
| default_sort_order | smallint | | Forum |
| default_forum_layout | smallint | | Forum |
| available_tags | jsonb | NOT NULL DEFAULT `'[]'` | Forum tags |
| flags | int | NOT NULL DEFAULT 0 |
| last_message_id | uuid | | Denormalized cursor |
| last_pin_timestamp | timestamptz | |
| created_at | timestamptz | NOT NULL DEFAULT now() |
| updated_at | timestamptz | NOT NULL DEFAULT now() |
| deleted_at | timestamptz | |

#### `channel_permission_overwrites`

| Column | Type | Constraints |
|--------|------|-------------|
| id | uuid | **PK** |
| channel_id | uuid | **FK→** `channels` **CASCADE** |
| target_type | overwrite_target_type | NOT NULL |
| target_id | uuid | NOT NULL | role_id or user_id |
| allow | bigint | NOT NULL DEFAULT 0 |
| deny | bigint | NOT NULL DEFAULT 0 |
| | | **UQ** `(channel_id, target_type, target_id)` |

#### `threads`

Model active threads; forum posts are threads with `type` metadata.

| Column | Type | Constraints |
|--------|------|-------------|
| id | uuid | **PK** | Often same as thread channel id if modeled as channel |
| parent_channel_id | uuid | **FK→** `channels` **CASCADE** |
| server_id | uuid | **FK→** `servers` **CASCADE** |
| owner_id | uuid | **FK→** `profiles` **SET NULL** |
| name | text | NOT NULL |
| message_count | int | NOT NULL DEFAULT 0 |
| member_count | int | NOT NULL DEFAULT 0 |
| archived | boolean | NOT NULL DEFAULT false |
| auto_archive_duration | int | NOT NULL DEFAULT 1440 |
| archive_timestamp | timestamptz | |
| locked | boolean | NOT NULL DEFAULT false |
| invitable | boolean | NOT NULL DEFAULT true |
| newly_created | boolean | NOT NULL DEFAULT false |
| applied_tags | uuid[] | NOT NULL DEFAULT `'{}'` |
| starter_message_id | uuid | **FK→** `messages` **SET NULL** |
| created_at | timestamptz | NOT NULL DEFAULT now() |

> Prefer modeling threads as `channels` rows with `type` in (`public_thread`,`private_thread`,`news_thread`) and `parent_id` pointing at parent — then `threads` becomes optional metadata. **Recommendation for this design:** threads are **first-class `channels`** with `parent_id` + flags; keep `thread_metadata` table:

#### `thread_metadata`

| Column | Type | Constraints |
|--------|------|-------------|
| channel_id | uuid | **PK FK→** `channels` **CASCADE** |
| archived | boolean | NOT NULL DEFAULT false |
| locked | boolean | NOT NULL DEFAULT false |
| invitable | boolean | NOT NULL DEFAULT true |
| auto_archive_duration | int | NOT NULL DEFAULT 1440 |
| archive_timestamp | timestamptz | |
| create_timestamp | timestamptz | NOT NULL DEFAULT now() |

#### `thread_members`

| Column | Type | Constraints |
|--------|------|-------------|
| thread_id | uuid | **FK→** `channels` **CASCADE** |
| user_id | uuid | **FK→** `profiles` **CASCADE** |
| join_timestamp | timestamptz | NOT NULL DEFAULT now() |
| flags | int | NOT NULL DEFAULT 0 |
| muted | boolean | NOT NULL DEFAULT false |
| mute_config | jsonb | |
| last_message_id | uuid | |
| | | **PK** `(thread_id, user_id)` |

#### `forum_tags`

| Column | Type | Constraints |
|--------|------|-------------|
| id | uuid | **PK** |
| channel_id | uuid | **FK→** `channels` **CASCADE** |
| name | text | NOT NULL |
| moderated | boolean | NOT NULL DEFAULT false |
| emoji | text | |
| | | **UQ** `(channel_id, name)` |

---

### 5.5 Messages & richness

#### `messages`

Unified guild/thread messages (not DMs).

| Column | Type | Constraints |
|--------|------|-------------|
| id | uuid | **PK** |
| channel_id | uuid | **FK→** `channels` **CASCADE** |
| author_id | uuid | **FK→** `profiles` **SET NULL** | NULL for webhooks |
| webhook_id | uuid | **FK→** `webhooks` **SET NULL** |
| application_id | uuid | **FK→** `applications` **SET NULL** |
| type | message_type | NOT NULL DEFAULT `'default'` |
| content | text | | Empty allowed if attachments |
| tts | boolean | NOT NULL DEFAULT false |
| mention_everyone | boolean | NOT NULL DEFAULT false |
| pinned | boolean | NOT NULL DEFAULT false |
| pinned_at | timestamptz | |
| pinned_by | uuid | **FK→** `profiles` **SET NULL** |
| flags | int | NOT NULL DEFAULT 0 |
| reply_to_id | uuid | **FK→** `messages(id)` **SET NULL** |
| thread_id | uuid | **FK→** `channels` **SET NULL** | Started thread |
| edited_at | timestamptz | |
| deleted_at | timestamptz | |
| created_at | timestamptz | NOT NULL DEFAULT now() |
| search_vector | tsvector | | Generated or maintained by trigger |

#### `message_mentions_users`

| Column | Type | Constraints |
|--------|------|-------------|
| message_id | uuid | **FK→** `messages` **CASCADE** |
| user_id | uuid | **FK→** `profiles` **CASCADE** |
| | | **PK** `(message_id, user_id)` |

#### `message_mentions_roles`

| Column | Type | Constraints |
|--------|------|-------------|
| message_id | uuid | **FK→** `messages` **CASCADE** |
| role_id | uuid | **FK→** `server_roles` **CASCADE** |
| | | **PK** `(message_id, role_id)` |

#### `message_mentions_channels`

| Column | Type | Constraints |
|--------|------|-------------|
| message_id | uuid | **FK→** `messages` **CASCADE** |
| channel_id | uuid | **FK→** `channels` **CASCADE** |
| | | **PK** `(message_id, channel_id)` |

#### `message_attachments`

| Column | Type | Constraints |
|--------|------|-------------|
| id | uuid | **PK** |
| message_id | uuid | **FK→** `messages` **CASCADE** |
| media_object_id | uuid | **FK→** `media_objects` **RESTRICT** |
| filename | text | NOT NULL |
| content_type | text | NOT NULL |
| size_bytes | bigint | NOT NULL |
| width | int | |
| height | int | |
| duration_secs | numeric | | Voice messages |
| waveform | text | |
| ephemeral | boolean | NOT NULL DEFAULT false |
| created_at | timestamptz | NOT NULL DEFAULT now() |

#### `message_embeds`

| Column | Type | Constraints |
|--------|------|-------------|
| id | uuid | **PK** |
| message_id | uuid | **FK→** `messages` **CASCADE** |
| position | int | NOT NULL DEFAULT 0 |
| payload | jsonb | NOT NULL |

#### `message_reactions`

| Column | Type | Constraints |
|--------|------|-------------|
| message_id | uuid | **FK→** `messages` **CASCADE** |
| user_id | uuid | **FK→** `profiles` **CASCADE** |
| emoji_id | uuid | **FK→** `custom_emojis` **CASCADE** NULL |
| emoji_name | text | NOT NULL | Unicode or custom name |
| emoji_animated | boolean | NOT NULL DEFAULT false |
| burst | boolean | NOT NULL DEFAULT false | Super reaction |
| created_at | timestamptz | NOT NULL DEFAULT now() |
| | | **UQ** `(message_id, user_id, emoji_name, COALESCE(emoji_id, '000…'))` |

#### `message_stickers`

| Column | Type | Constraints |
|--------|------|-------------|
| message_id | uuid | **FK→** `messages` **CASCADE** |
| sticker_id | uuid | **FK→** `stickers` **CASCADE** |
| | | **PK** `(message_id, sticker_id)` |

#### `message_components`

Interactive components (buttons/selects) payload snapshot.

| Column | Type | Constraints |
|--------|------|-------------|
| message_id | uuid | **PK FK→** `messages` **CASCADE** |
| components | jsonb | NOT NULL |

#### `polls`

| Column | Type | Constraints |
|--------|------|-------------|
| message_id | uuid | **PK FK→** `messages` **CASCADE** |
| question | text | NOT NULL |
| allow_multiselect | boolean | NOT NULL DEFAULT false |
| expiry | timestamptz | |
| layout_type | poll_layout | NOT NULL DEFAULT `'default'` |
| results_finalized | boolean | NOT NULL DEFAULT false |

#### `poll_answers`

| Column | Type | Constraints |
|--------|------|-------------|
| id | uuid | **PK** |
| poll_message_id | uuid | **FK→** `polls` **CASCADE** |
| answer_id | int | NOT NULL |
| text | text | |
| emoji | text | |
| | | **UQ** `(poll_message_id, answer_id)` |

#### `poll_votes`

| Column | Type | Constraints |
|--------|------|-------------|
| poll_message_id | uuid | **FK→** `polls` **CASCADE** |
| answer_id | int | NOT NULL |
| user_id | uuid | **FK→** `profiles` **CASCADE** |
| created_at | timestamptz | NOT NULL DEFAULT now() |
| | | **PK** `(poll_message_id, answer_id, user_id)` |

#### `message_bookmarks` (Save for Later)

| Column | Type | Constraints |
|--------|------|-------------|
| user_id | uuid | **FK→** `profiles` **CASCADE** |
| message_id | uuid | **FK→** `messages` **CASCADE** |
| created_at | timestamptz | NOT NULL DEFAULT now() |
| | | **PK** `(user_id, message_id)` |

---

### 5.6 Direct messages

#### `dm_channels`

| Column | Type | Constraints |
|--------|------|-------------|
| id | uuid | **PK** |
| is_group | boolean | NOT NULL DEFAULT false |
| name | text | | Group DM name |
| icon_path | text | |
| owner_id | uuid | **FK→** `profiles` **SET NULL** | Group owner |
| last_message_id | uuid | |
| created_at | timestamptz | NOT NULL DEFAULT now() |

#### `dm_participants`

| Column | Type | Constraints |
|--------|------|-------------|
| dm_channel_id | uuid | **FK→** `dm_channels` **CASCADE** |
| user_id | uuid | **FK→** `profiles` **CASCADE** |
| nick | text | | Group nick |
| joined_at | timestamptz | NOT NULL DEFAULT now() |
| hidden | boolean | NOT NULL DEFAULT false | Close DM |
| | | **PK** `(dm_channel_id, user_id)` |

#### `dm_messages`

Mirror of `messages` subset (keeps RLS simple).

| Column | Type | Constraints |
|--------|------|-------------|
| id | uuid | **PK** |
| dm_channel_id | uuid | **FK→** `dm_channels` **CASCADE** |
| author_id | uuid | **FK→** `profiles` **CASCADE** |
| content | text | |
| type | message_type | NOT NULL DEFAULT `'default'` |
| reply_to_id | uuid | **FK→** `dm_messages` **SET NULL** |
| flags | int | NOT NULL DEFAULT 0 |
| edited_at | timestamptz | |
| deleted_at | timestamptz | |
| created_at | timestamptz | NOT NULL DEFAULT now() |

#### `dm_message_attachments` / `dm_message_reactions`

Same shape as guild tables with **FK CASCADE** to `dm_messages`.

For 1:1 uniqueness optional:

#### `dm_channel_pairs` (optional)

| Column | Type | Constraints |
|--------|------|-------------|
| user_a | uuid | **FK→** `profiles` **CASCADE** |
| user_b | uuid | **FK→** `profiles` **CASCADE** |
| dm_channel_id | uuid | **UQ FK→** `dm_channels` **CASCADE** |
| | | **PK** `(user_a, user_b)` **CHECK** `user_a < user_b` |

---

### 5.7 Expressions: emoji, stickers, soundboard

#### `custom_emojis`

| Column | Type | Constraints |
|--------|------|-------------|
| id | uuid | **PK** |
| server_id | uuid | **FK→** `servers` **CASCADE** |
| name | text | NOT NULL |
| image_path | text | NOT NULL |
| animated | boolean | NOT NULL DEFAULT false |
| available | boolean | NOT NULL DEFAULT true |
| managed | boolean | NOT NULL DEFAULT false |
| require_colons | boolean | NOT NULL DEFAULT true |
| created_by | uuid | **FK→** `profiles` **SET NULL** |
| created_at | timestamptz | NOT NULL DEFAULT now() |
| | | **UQ** `(server_id, name)` |

#### `custom_emoji_roles` (role-restricted emoji)

| Column | Type | Constraints |
|--------|------|-------------|
| emoji_id | uuid | **FK→** `custom_emojis` **CASCADE** |
| role_id | uuid | **FK→** `server_roles` **CASCADE** |
| | | **PK** `(emoji_id, role_id)` |

#### `sticker_packs`

| Column | Type | Constraints |
|--------|------|-------------|
| id | uuid | **PK** |
| name | text | NOT NULL |
| description | text | |
| cover_sticker_id | uuid | |
| banner_path | text | |
| sku_id | text | | Commerce |
| is_official | boolean | NOT NULL DEFAULT false |

#### `stickers`

| Column | Type | Constraints |
|--------|------|-------------|
| id | uuid | **PK** |
| pack_id | uuid | **FK→** `sticker_packs` **SET NULL** |
| server_id | uuid | **FK→** `servers` **CASCADE** NULL | Guild sticker |
| name | text | NOT NULL |
| description | text | |
| tags | text | |
| type | smallint | NOT NULL | standard/guild |
| format_type | smallint | NOT NULL | png/apng/lottie/gif |
| asset_path | text | NOT NULL |
| available | boolean | NOT NULL DEFAULT true |
| created_at | timestamptz | NOT NULL DEFAULT now() |

#### `soundboard_sounds`

| Column | Type | Constraints |
|--------|------|-------------|
| id | uuid | **PK** |
| server_id | uuid | **FK→** `servers` **CASCADE** |
| name | text | NOT NULL |
| sound_path | text | NOT NULL |
| volume | numeric | NOT NULL DEFAULT 1 |
| emoji | text | |
| available | boolean | NOT NULL DEFAULT true |
| created_by | uuid | **FK→** `profiles` **SET NULL** |
| created_at | timestamptz | NOT NULL DEFAULT now() |

---

### 5.8 Invites

#### `invites`

| Column | Type | Constraints |
|--------|------|-------------|
| id | uuid | **PK** |
| code | citext | **UQ NOT NULL** |
| server_id | uuid | **FK→** `servers` **CASCADE** |
| channel_id | uuid | **FK→** `channels` **SET NULL** |
| inviter_id | uuid | **FK→** `profiles` **SET NULL** |
| target_type | invite_target_type | NOT NULL DEFAULT `'none'` |
| target_user_id | uuid | **FK→** `profiles` **SET NULL** |
| target_application_id | uuid | **FK→** `applications` **SET NULL** |
| max_age | int | NOT NULL DEFAULT 86400 | Seconds; 0 = forever |
| max_uses | int | NOT NULL DEFAULT 0 | 0 = unlimited |
| uses | int | NOT NULL DEFAULT 0 |
| temporary | boolean | NOT NULL DEFAULT false | Kick on disconnect |
| created_at | timestamptz | NOT NULL DEFAULT now() |
| expires_at | timestamptz | | Generated/maintained |

#### `invite_uses`

| Column | Type | Constraints |
|--------|------|-------------|
| id | uuid | **PK** |
| invite_id | uuid | **FK→** `invites` **CASCADE** |
| user_id | uuid | **FK→** `profiles` **SET NULL** |
| joined_at | timestamptz | NOT NULL DEFAULT now() |

---

### 5.9 Voice / stage metadata

Media SFU is external; Postgres stores **signaling state**.

#### `voice_states`

| Column | Type | Constraints |
|--------|------|-------------|
| server_id | uuid | **FK→** `servers` **CASCADE** |
| channel_id | uuid | **FK→** `channels` **CASCADE** |
| user_id | uuid | **FK→** `profiles` **CASCADE** |
| session_id | text | NOT NULL |
| deaf | boolean | NOT NULL DEFAULT false |
| mute | boolean | NOT NULL DEFAULT false |
| self_deaf | boolean | NOT NULL DEFAULT false |
| self_mute | boolean | NOT NULL DEFAULT false |
| self_stream | boolean | NOT NULL DEFAULT false |
| self_video | boolean | NOT NULL DEFAULT false |
| suppress | boolean | NOT NULL DEFAULT false | Stage |
| request_to_speak_timestamp | timestamptz | |
| updated_at | timestamptz | NOT NULL DEFAULT now() |
| | | **PK** `(server_id, user_id)` |

#### `stage_instances`

| Column | Type | Constraints |
|--------|------|-------------|
| id | uuid | **PK** |
| server_id | uuid | **FK→** `servers` **CASCADE** |
| channel_id | uuid | **UQ FK→** `channels` **CASCADE** |
| topic | text | NOT NULL |
| privacy_level | smallint | NOT NULL DEFAULT 2 |
| discoverable_disabled | boolean | NOT NULL DEFAULT false |
| scheduled_event_id | uuid | **FK→** `scheduled_events` **SET NULL** |
| created_at | timestamptz | NOT NULL DEFAULT now() |

---

### 5.10 Scheduled events

#### `scheduled_events`

| Column | Type | Constraints |
|--------|------|-------------|
| id | uuid | **PK** |
| server_id | uuid | **FK→** `servers` **CASCADE** |
| channel_id | uuid | **FK→** `channels` **SET NULL** |
| creator_id | uuid | **FK→** `profiles` **SET NULL** |
| name | text | NOT NULL |
| description | text | |
| image_path | text | |
| scheduled_start_time | timestamptz | NOT NULL |
| scheduled_end_time | timestamptz | |
| privacy_level | smallint | NOT NULL DEFAULT 2 |
| status | scheduled_event_status | NOT NULL DEFAULT `'scheduled'` |
| entity_type | scheduled_event_entity | NOT NULL |
| entity_metadata | jsonb | NOT NULL DEFAULT `'{}'` | location etc. |
| user_count | int | NOT NULL DEFAULT 0 | Cached |
| created_at | timestamptz | NOT NULL DEFAULT now() |
| updated_at | timestamptz | NOT NULL DEFAULT now() |

#### `scheduled_event_users`

| Column | Type | Constraints |
|--------|------|-------------|
| event_id | uuid | **FK→** `scheduled_events` **CASCADE** |
| user_id | uuid | **FK→** `profiles` **CASCADE** |
| interested | boolean | NOT NULL DEFAULT true |
| created_at | timestamptz | NOT NULL DEFAULT now() |
| | | **PK** `(event_id, user_id)` |

---

### 5.11 Moderation & AutoMod

#### `moderation_cases`

| Column | Type | Constraints |
|--------|------|-------------|
| id | uuid | **PK** |
| server_id | uuid | **FK→** `servers` **CASCADE** |
| target_user_id | uuid | **FK→** `profiles` **CASCADE** |
| moderator_id | uuid | **FK→** `profiles` **SET NULL** |
| action | moderation_action | NOT NULL |
| reason | text | |
| duration_seconds | int | | Timeouts |
| expires_at | timestamptz | |
| metadata | jsonb | NOT NULL DEFAULT `'{}'` |
| created_at | timestamptz | NOT NULL DEFAULT now() |

#### `automod_rules`

| Column | Type | Constraints |
|--------|------|-------------|
| id | uuid | **PK** |
| server_id | uuid | **FK→** `servers` **CASCADE** |
| name | text | NOT NULL |
| event_type | automod_event_type | NOT NULL |
| trigger_type | smallint | NOT NULL |
| trigger_metadata | jsonb | NOT NULL DEFAULT `'{}'` |
| actions | jsonb | NOT NULL DEFAULT `'[]'` |
| enabled | boolean | NOT NULL DEFAULT true |
| exempt_roles | uuid[] | NOT NULL DEFAULT `'{}'` |
| exempt_channels | uuid[] | NOT NULL DEFAULT `'{}'` |
| position | int | NOT NULL DEFAULT 0 |
| created_at | timestamptz | NOT NULL DEFAULT now() |

#### `automod_actions_log`

| Column | Type | Constraints |
|--------|------|-------------|
| id | uuid | **PK** |
| rule_id | uuid | **FK→** `automod_rules` **SET NULL** |
| server_id | uuid | **FK→** `servers` **CASCADE** |
| user_id | uuid | **FK→** `profiles` **SET NULL** |
| channel_id | uuid | **FK→** `channels` **SET NULL** |
| message_id | uuid | |
| action | jsonb | NOT NULL |
| created_at | timestamptz | NOT NULL DEFAULT now() |

#### `content_reports`

| Column | Type | Constraints |
|--------|------|-------------|
| id | uuid | **PK** |
| reporter_id | uuid | **FK→** `profiles` **SET NULL** |
| server_id | uuid | **FK→** `servers` **SET NULL** |
| channel_id | uuid | **FK→** `channels` **SET NULL** |
| message_id | uuid | |
| reported_user_id | uuid | **FK→** `profiles` **SET NULL** |
| reason | text | NOT NULL |
| status | report_status | NOT NULL DEFAULT `'open'` |
| resolver_id | uuid | **FK→** `profiles` **SET NULL** |
| created_at | timestamptz | NOT NULL DEFAULT now() |
| resolved_at | timestamptz | |

---

### 5.12 Webhooks, applications, integrations

#### `applications`

| Column | Type | Constraints |
|--------|------|-------------|
| id | uuid | **PK** |
| owner_id | uuid | **FK→** `profiles` **SET NULL** |
| name | text | NOT NULL |
| icon_path | text | |
| description | text | |
| bot_user_id | uuid | **UQ FK→** `profiles` **SET NULL** | Bot account |
| flags | int | NOT NULL DEFAULT 0 |
| redirect_uris | text[] | NOT NULL DEFAULT `'{}'` |
| created_at | timestamptz | NOT NULL DEFAULT now() |

#### `webhooks`

| Column | Type | Constraints |
|--------|------|-------------|
| id | uuid | **PK** |
| type | webhook_type | NOT NULL |
| server_id | uuid | **FK→** `servers` **CASCADE** NULL |
| channel_id | uuid | **FK→** `channels` **CASCADE** |
| name | text | NOT NULL |
| avatar_path | text | |
| application_id | uuid | **FK→** `applications` **SET NULL** |
| token_hash | text | | Store hash only |
| created_by | uuid | **FK→** `profiles` **SET NULL** |
| created_at | timestamptz | NOT NULL DEFAULT now() |

#### `server_integrations`

| Column | Type | Constraints |
|--------|------|-------------|
| id | uuid | **PK** |
| server_id | uuid | **FK→** `servers` **CASCADE** |
| type | text | NOT NULL | twitch, youtube, discord bot… |
| name | text | |
| account | jsonb | NOT NULL DEFAULT `'{}'` |
| application_id | uuid | **FK→** `applications` **SET NULL** |
| enabled | boolean | NOT NULL DEFAULT true |
| syncing | boolean | NOT NULL DEFAULT false |
| role_id | uuid | **FK→** `server_roles` **SET NULL** |
| expire_behavior | smallint | |
| expire_grace_period | int | |
| synced_at | timestamptz | |
| created_at | timestamptz | NOT NULL DEFAULT now() |

#### `application_commands`

Slash commands registry (global or guild).

| Column | Type | Constraints |
|--------|------|-------------|
| id | uuid | **PK** |
| application_id | uuid | **FK→** `applications` **CASCADE** |
| server_id | uuid | **FK→** `servers` **CASCADE** NULL | NULL = global |
| name | text | NOT NULL |
| description | text | |
| options | jsonb | NOT NULL DEFAULT `'[]'` |
| default_member_permissions | bigint | |
| dm_permission | boolean | NOT NULL DEFAULT true |
| version | uuid | NOT NULL DEFAULT gen_random_uuid() |
| | | **UQ** `(application_id, server_id, name)` |

---

### 5.13 Audit log

#### `audit_log_entries`

| Column | Type | Constraints |
|--------|------|-------------|
| id | uuid | **PK** |
| server_id | uuid | **FK→** `servers` **CASCADE** |
| actor_id | uuid | **FK→** `profiles` **SET NULL** |
| action_type | int | NOT NULL | Discord-style action enum int |
| target_type | text | |
| target_id | uuid | |
| changes | jsonb | NOT NULL DEFAULT `'[]'` |
| reason | text | |
| options | jsonb | NOT NULL DEFAULT `'{}'` |
| created_at | timestamptz | NOT NULL DEFAULT now() |

---

### 5.14 Read state, mutes, notifications, inbox

#### `channel_read_states`

| Column | Type | Constraints |
|--------|------|-------------|
| user_id | uuid | **FK→** `profiles` **CASCADE** |
| channel_id | uuid | **FK→** `channels` **CASCADE** |
| last_read_message_id | uuid | |
| last_read_at | timestamptz | NOT NULL DEFAULT now() |
| mention_count | int | NOT NULL DEFAULT 0 |
| | | **PK** `(user_id, channel_id)` |

#### `dm_read_states`

| Column | Type | Constraints |
|--------|------|-------------|
| user_id | uuid | **FK→** `profiles` **CASCADE** |
| dm_channel_id | uuid | **FK→** `dm_channels` **CASCADE** |
| last_read_message_id | uuid | |
| last_read_at | timestamptz | NOT NULL DEFAULT now() |
| | | **PK** `(user_id, dm_channel_id)` |

#### `user_guild_settings`

Per-user per-server notification prefs.

| Column | Type | Constraints |
|--------|------|-------------|
| user_id | uuid | **FK→** `profiles` **CASCADE** |
| server_id | uuid | **FK→** `servers` **CASCADE** |
| muted | boolean | NOT NULL DEFAULT false |
| mute_config | jsonb | |
| message_notifications | notification_level | |
| mobile_push | boolean | NOT NULL DEFAULT true |
| suppress_everyone | boolean | NOT NULL DEFAULT false |
| suppress_roles | boolean | NOT NULL DEFAULT false |
| hide_muted_channels | boolean | NOT NULL DEFAULT false |
| channel_overrides | jsonb | NOT NULL DEFAULT `'{}'` |
| | | **PK** `(user_id, server_id)` |

#### `channel_mutes`

| Column | Type | Constraints |
|--------|------|-------------|
| user_id | uuid | **FK→** `profiles` **CASCADE** |
| channel_id | uuid | **FK→** `channels` **CASCADE** |
| mute_config | jsonb | NOT NULL |
| | | **PK** `(user_id, channel_id)` |

#### `notification_inbox_items`

Derived + durable inbox (mentions, friend requests, etc.).

| Column | Type | Constraints |
|--------|------|-------------|
| id | uuid | **PK** |
| user_id | uuid | **FK→** `profiles` **CASCADE** |
| category | text | NOT NULL | mention\|friend\|server\|system |
| title | text | NOT NULL |
| body | text | |
| reference | jsonb | NOT NULL DEFAULT `'{}'` | ids for deep link |
| read_at | timestamptz | |
| created_at | timestamptz | NOT NULL DEFAULT now() |

---

### 5.15 Presence (durable optional)

Ephemeral presence should use Realtime Presence. Optional durable:

#### `presence_snapshots`

| Column | Type | Constraints |
|--------|------|-------------|
| user_id | uuid | **PK FK→** `profiles` **CASCADE** |
| status | user_status | NOT NULL |
| custom_status | text | |
| activities | jsonb | NOT NULL DEFAULT `'[]'` | Rich presence |
| client_status | jsonb | NOT NULL DEFAULT `'{}'` | desktop/mobile/web |
| last_seen_at | timestamptz | NOT NULL DEFAULT now() |

---

### 5.16 Media registry

#### `media_objects`

| Column | Type | Constraints |
|--------|------|-------------|
| id | uuid | **PK** |
| owner_id | uuid | **FK→** `profiles` **SET NULL** |
| bucket | text | NOT NULL |
| path | text | NOT NULL |
| content_type | text | NOT NULL |
| size_bytes | bigint | NOT NULL |
| purpose | text | NOT NULL | avatar\|banner\|attachment\|… |
| sha256 | text | |
| status | text | NOT NULL DEFAULT `'pending'` | pending\|ready\|rejected |
| created_at | timestamptz | NOT NULL DEFAULT now() |
| | | **UQ** `(bucket, path)` |

---

### 5.17 Discover & safety

#### `discovery_categories`

| Column | Type | Constraints |
|--------|------|-------------|
| id | uuid | **PK** |
| name | text | **UQ NOT NULL** |
| position | int | NOT NULL DEFAULT 0 |

#### `server_discovery_categories`

| Column | Type | Constraints |
|--------|------|-------------|
| server_id | uuid | **FK→** `servers` **CASCADE** |
| category_id | uuid | **FK→** `discovery_categories` **CASCADE** |
| | | **PK** `(server_id, category_id)` |

#### `server_discovery_keywords`

| Column | Type | Constraints |
|--------|------|-------------|
| server_id | uuid | **FK→** `servers` **CASCADE** |
| keyword | citext | NOT NULL |
| | | **PK** `(server_id, keyword)` |

---

### 5.18 Billing stubs (Nitro / Shop)

#### `products`

| Column | Type | Constraints |
|--------|------|-------------|
| id | uuid | **PK** |
| sku | text | **UQ NOT NULL** |
| name | text | NOT NULL |
| description | text | |
| type | text | NOT NULL | subscription\|one_time\|collectible |
| price_cents | int | NOT NULL |
| currency | char(3) | NOT NULL DEFAULT `'USD'` |
| metadata | jsonb | NOT NULL DEFAULT `'{}'` |
| active | boolean | NOT NULL DEFAULT true |

#### `subscriptions`

| Column | Type | Constraints |
|--------|------|-------------|
| id | uuid | **PK** |
| user_id | uuid | **FK→** `profiles` **CASCADE** |
| product_id | uuid | **FK→** `products` **RESTRICT** |
| status | subscription_status | NOT NULL |
| current_period_end | timestamptz | |
| cancel_at_period_end | boolean | NOT NULL DEFAULT false |
| stripe_subscription_id | text | **UQ** |
| created_at | timestamptz | NOT NULL DEFAULT now() |
| updated_at | timestamptz | NOT NULL DEFAULT now() |

#### `entitlements`

| Column | Type | Constraints |
|--------|------|-------------|
| id | uuid | **PK** |
| user_id | uuid | **FK→** `profiles` **CASCADE** |
| sku | text | NOT NULL |
| source | text | NOT NULL | nitro\|quest\|purchase |
| starts_at | timestamptz | NOT NULL DEFAULT now() |
| ends_at | timestamptz | |
| metadata | jsonb | NOT NULL DEFAULT `'{}'` |

#### `inventory_items` (avatar decorations, nameplates)

| Column | Type | Constraints |
|--------|------|-------------|
| id | uuid | **PK** |
| user_id | uuid | **FK→** `profiles` **CASCADE** |
| sku | text | NOT NULL |
| equipped | boolean | NOT NULL DEFAULT false |
| acquired_at | timestamptz | NOT NULL DEFAULT now() |

#### `quests` / `user_quest_progress`

| Column | Type | Constraints |
|--------|------|-------------|
| id | uuid | **PK** |
| slug | text | **UQ NOT NULL** |
| title | text | NOT NULL |
| description | text | |
| reward | jsonb | NOT NULL |
| starts_at | timestamptz | |
| ends_at | timestamptz | |
| active | boolean | NOT NULL DEFAULT true |

| Column | Type | Constraints |
|--------|------|-------------|
| quest_id | uuid | **FK→** `quests` **CASCADE** |
| user_id | uuid | **FK→** `profiles` **CASCADE** |
| progress | int | NOT NULL DEFAULT 0 |
| completed_at | timestamptz | |
| | | **PK** `(quest_id, user_id)` |

---

### 5.19 Profile widgets (Board / Wishlist)

Matches modern Discord profile widgets UI.

#### `profile_widgets`

| Column | Type | Constraints |
|--------|------|-------------|
| id | uuid | **PK** |
| user_id | uuid | **FK→** `profiles` **CASCADE** |
| type | text | NOT NULL | game\|wishlist\|custom |
| title | text | NOT NULL |
| position | int | NOT NULL DEFAULT 0 |
| payload | jsonb | NOT NULL DEFAULT `'{}'` |
| image_path | text | |
| created_at | timestamptz | NOT NULL DEFAULT now() |

---

## 6. Indexes

### Identity & social

```text
profiles (username)                          -- UQ already
profiles USING gin (username gin_trgm_ops)   -- search
friendships (user_a), (user_b)
friendships (requested_by, status)
user_blocks (blocked_id)
user_connections (user_id)
```

### Servers & members

```text
server_members (user_id)                     -- "my servers"
server_members (server_id, joined_at)
server_member_roles (role_id)
server_roles (server_id, position)
servers (owner_id)
servers (is_discoverable) WHERE is_discoverable AND deleted_at IS NULL
servers (vanity_code) WHERE vanity_code IS NOT NULL
server_bans (user_id)
server_boosts (server_id) WHERE ended_at IS NULL
```

### Channels & messages

```text
channels (server_id, position) WHERE deleted_at IS NULL
channels (parent_id, position)
channel_permission_overwrites (channel_id)
messages (channel_id, created_at DESC) WHERE deleted_at IS NULL
messages (channel_id, id DESC)                               -- keyset pagination
messages (author_id, created_at DESC)
messages (channel_id) WHERE pinned AND deleted_at IS NULL
messages USING gin (search_vector)
message_reactions (message_id)
message_attachments (message_id)
message_mentions_users (user_id, message_id)                 -- inbox reverse lookup
thread_members (user_id)
```

### DMs

```text
dm_participants (user_id)
dm_messages (dm_channel_id, created_at DESC) WHERE deleted_at IS NULL
dm_channel_pairs (dm_channel_id)
```

### Invites, events, moderation

```text
invites (code) -- UQ
invites (server_id)
scheduled_events (server_id, scheduled_start_time)
scheduled_event_users (user_id)
moderation_cases (server_id, created_at DESC)
moderation_cases (target_user_id)
automod_rules (server_id) WHERE enabled
audit_log_entries (server_id, created_at DESC)
```

### Read state & inbox

```text
channel_read_states (user_id)
notification_inbox_items (user_id, created_at DESC) WHERE read_at IS NULL
voice_states (channel_id)
voice_states (user_id)
```

### Media & billing

```text
media_objects (owner_id, created_at DESC)
media_objects (status) WHERE status = 'pending'
subscriptions (user_id) WHERE status = 'active'
entitlements (user_id, sku)
```

---

## 7. Cascading rules (summary)

| Parent | Child | ON DELETE |
|--------|-------|-----------|
| `auth.users` | `profiles` | **CASCADE** |
| `profiles` | settings, devices, notes authored, friendships, blocks, media owned | **CASCADE** / notes CASCADE |
| `profiles` | `servers.owner_id` | **RESTRICT** (force ownership transfer) |
| `servers` | roles, members, channels, invites, emojis, stickers, sounds, events, bans, audit, automod, webhooks, boosts, integrations | **CASCADE** |
| `channels` | overwrites, messages, thread_metadata, thread_members, read states, mutes, stage instance | **CASCADE** |
| `messages` | attachments, embeds, reactions, stickers, mentions, components, polls | **CASCADE** |
| `dm_channels` | participants, dm_messages (+ children) | **CASCADE** |
| `server_roles` | member_roles, emoji_roles, overwrite targets (app-enforced) | **CASCADE** on join tables |
| `applications` | commands, oauth grants | **CASCADE** |
| `products` | subscriptions | **RESTRICT** |
| `media_objects` | referenced by attachments | **RESTRICT** until detach |
| `scheduled_events` | event users | **CASCADE** |
| `invites` | invite_uses | **CASCADE** |

**SET NULL** used when historical attribution should survive (ban moderator, webhook author, message webhook_id).

---

## 8. RLS policies

Assume `ALTER TABLE … ENABLE ROW LEVEL SECURITY` + `FORCE ROW LEVEL SECURITY` on all tables below. Roles: `anon` (no access), `authenticated` (user JWT), `service_role` (bypass).

Policies are described as **predicates**; implement with `USING` / `WITH CHECK`.

### 8.1 Profiles & settings

| Table | SELECT | INSERT | UPDATE | DELETE |
|-------|--------|--------|--------|--------|
| `profiles` | Authenticated can read non-deleted; hide `email` (not stored here) | Trigger/service only | `id = auth.uid()` | Forbidden (soft-delete via update) |
| `user_settings` | Own row | Own row | Own row | Forbidden |
| `user_connections` | Own, or target allows visibility | Own | Own | Own |
| `user_notes` | `author_id = auth.uid()` | Same | Same | Same |
| `user_devices` | Own | Own | Own | Own |
| `oauth_authorized_apps` | Own | Own | Own | Own |
| `profile_widgets` | Public read authenticated; write own | Own | Own | Own |

### 8.2 Social

| Table | Policy |
|-------|--------|
| `friendships` | SELECT/UPDATE/DELETE if `auth.uid()` IN (`user_a`,`user_b`); INSERT if `requested_by = auth.uid()` and not blocked |
| `user_blocks` | All ops where `blocker_id = auth.uid()`; SELECT also if involved for enforcement helpers |

### 8.3 Servers & members

| Table | SELECT | INSERT | UPDATE | DELETE |
|-------|--------|--------|--------|--------|
| `servers` | Member OR (`is_discoverable` AND not deleted) | Authenticated (`owner_id = auth.uid()`) | `has_server_perm(MANAGE_SERVER)` OR owner | Owner only (or transfer then delete) |
| `server_roles` | Members | `MANAGE_ROLES` | `MANAGE_ROLES` (position rules in trigger) | `MANAGE_ROLES` AND NOT `is_everyone` |
| `server_members` | Members of same server | Via `redeem_invite` RPC / owner add | Self nickname OR `MANAGE_NICKNAMES` / timeouts via `MODERATE_MEMBERS` | Self leave OR `KICK_MEMBERS` |
| `server_member_roles` | Members | `MANAGE_ROLES` | n/a | `MANAGE_ROLES` |
| `server_bans` | `BAN_MEMBERS` or `VIEW_AUDIT_LOG` | `BAN_MEMBERS` | Forbidden | `BAN_MEMBERS` (unban) |
| `server_welcome_screen` / onboarding / templates | Members (templates public by code) | Manage server | Manage server | Manage server |
| `server_boosts` | Members | Own boost insert | Own end | Restricted |

### 8.4 Channels & messages

| Table | SELECT | INSERT | UPDATE | DELETE |
|-------|--------|--------|--------|--------|
| `channels` | `has_perm(VIEW_CHANNEL)` | `MANAGE_CHANNELS` | `MANAGE_CHANNELS` | Soft via `MANAGE_CHANNELS` |
| `channel_permission_overwrites` | View channel | `MANAGE_ROLES` | Same | Same |
| `thread_metadata` / `thread_members` | View parent/thread | Join rules + `CREATE_*_THREADS` | Self mute flags | Leave |
| `forum_tags` | View forum | `MANAGE_CHANNELS` | Same | Same |
| `messages` | `has_perm(VIEW_CHANNEL)` AND (`deleted_at IS NULL` OR `MANAGE_MESSAGES`) AND history bit | `SEND_MESSAGES` (+ thread bits) | Author content OR pin with `MANAGE_MESSAGES` | Soft-delete author OR `MANAGE_MESSAGES` |
| `message_*` children | If parent message visible | If can send/react/attach | Author limited | Cascade via parent / own reaction |
| `polls` / votes | If message visible | Vote if not expired | Finalize restricted | Cascade |
| `message_bookmarks` | Own | Own | — | Own |

### 8.5 DMs

| Table | Policy |
|-------|--------|
| `dm_channels` | Participant only |
| `dm_participants` | Participant; INSERT via create-DM RPC (friendship/block checks) |
| `dm_messages` | Participant; INSERT author must be participant; UPDATE/DELETE own (soft) |
| `dm_*` children | Same visibility as parent DM message |

Block check: cannot create/open DM if `user_blocks` either direction (product choice: allow message requests — then add `message_request` state on participants).

### 8.6 Expressions & invites

| Table | SELECT | Write |
|-------|--------|-------|
| `custom_emojis` / stickers / sounds | Members (role-gated emoji via exists on `custom_emoji_roles`) | `MANAGE_EXPRESSIONS` / `CREATE_EXPRESSIONS` |
| `invites` | Members with `CREATE_INSTANT_INVITE` OR all members (product) | Create with invite perm; delete creator or `MANAGE_SERVER` |
| `invite_uses` | `MANAGE_SERVER` | Insert via redeem RPC only |

### 8.7 Voice, events, moderation

| Table | Policy |
|-------|--------|
| `voice_states` | SELECT members; UPSERT own row if `CONNECT`; mods update others with mute/deafen/move perms |
| `stage_instances` | Members SELECT; `MANAGE_CHANNELS`/`MANAGE_EVENTS` write |
| `scheduled_events` | Members SELECT; `CREATE_EVENTS`/`MANAGE_EVENTS` write |
| `scheduled_event_users` | Members; upsert own interest |
| `moderation_cases` | `KICK/BAN/MODERATE/VIEW_AUDIT` as appropriate |
| `automod_rules` | `MANAGE_SERVER` |
| `automod_actions_log` | `MANAGE_SERVER` / `VIEW_AUDIT_LOG` |
| `content_reports` | Insert own; staff role via `profiles.flags` or service role |

### 8.8 Apps, webhooks, audit

| Table | Policy |
|-------|--------|
| `webhooks` | SELECT/manage with `MANAGE_WEBHOOKS`; token never selected by clients |
| `server_integrations` | `MANAGE_SERVER` |
| `applications` | Owner SELECT/UPDATE; public metadata SELECT authenticated |
| `application_commands` | Readable by members for guild cmds; write by app owner / bot token path (service) |
| `audit_log_entries` | SELECT `VIEW_AUDIT_LOG`; INSERT trigger/service only |
| `oauth_authorized_apps` | Own |

### 8.9 Read state, inbox, presence, media

| Table | Policy |
|-------|--------|
| `channel_read_states` / `dm_read_states` / mutes / `user_guild_settings` | Own rows only |
| `notification_inbox_items` | Own |
| `presence_snapshots` | Read: self, friends, or shared server members; write: self only |
| `media_objects` | SELECT: owner OR referenced by visible message/attachment; INSERT/UPDATE own pending; DELETE owner |

### 8.10 Discover & billing

| Table | Policy |
|-------|--------|
| Discovery tables | Public categories SELECT; server keywords managed by `MANAGE_SERVER` |
| `products` / `quests` | SELECT active; writes service role |
| `subscriptions` / `entitlements` / `inventory_items` / quest progress | Own SELECT; writes via webhooks/service |

### 8.11 Storage (`storage.objects`) policies

Buckets: `avatars`, `banners`, `server-icons` (public read), `attachments`, `emojis`, `stickers`, `sounds`, `event-covers` (private).

| Bucket | SELECT | INSERT | UPDATE/DELETE |
|--------|--------|--------|---------------|
| `avatars` / `banners` | Public read | Path prefix `auth.uid()` | Owner |
| `server-icons` | Public read | Member with `MANAGE_SERVER`; path `serverId/...` | Same |
| `attachments` | Signed URL or RLS: member of channel encoded in path | Authenticated with size/MIME checks; path contains uid | Owner or message author |
| `emojis` / `stickers` / `sounds` | Members of server (path prefix server id) | Expression perms | Same |

Use `storage.foldername(name)[1] = auth.uid()::text` pattern for user-scoped uploads.

---

## 9. RPCs (SECURITY DEFINER) required for correctness

| RPC | Why not plain insert |
|-----|----------------------|
| `create_server(name, icon…)` | Creates server, @everyone role, owner membership, default channels atomically |
| `redeem_invite(code)` | Atomic uses++, ban checks, member insert |
| `create_dm(target_user_id)` | Friendship/block checks + pair uniqueness |
| `create_group_dm(user_ids[])` | Participant fan-out |
| `transfer_ownership(server_id, new_owner)` | Avoids RESTRICT dead-ends |
| `soft_delete_message(id)` | Tombstone + optional attachment GC enqueue |
| `search_messages(query, cursor)` | Enforces per-channel permission in one round trip |

---

## 10. Realtime publication checklist

Publish (supabase_realtime):

- `messages`, `message_reactions`, `channels`, `server_members`, `server_roles`  
- `dm_messages`, `dm_participants`  
- `voice_states`, `stage_instances`  
- `scheduled_events`, `scheduled_event_users`  
- `friendships`, `notification_inbox_items`  
- `typing` → **Broadcast only** (no table)

Do **not** publish: `audit_log_entries` (optional), `subscriptions`, webhook tokens, `automod_rules` (optional).

---

## 11. Integrity triggers (non-exhaustive)

1. `profiles` bootstrap on `auth.users` insert  
2. One `is_everyone` role per server  
3. Friendship pair ordering (`user_a < user_b`)  
4. `server_member_roles.role_id` must belong to same `server_id`  
5. Channel `parent_id` must be `guild_category` in same server  
6. Message create bumps `channels.last_message_id`  
7. Ban removes `server_members` row  
8. Timeout expiry job clears `communication_disabled_until`  
9. Invite `expires_at` from `max_age`  
10. Prevent last owner leave without transfer  

---

## 12. Phased enablement (implementation hint)

| Wave | Tables |
|------|--------|
| W1 | profiles, user_settings, servers, roles, members, channels, overwrites, messages (+ attachments/reactions), invites, read_states, media_objects |
| W2 | friendships, blocks, dm_*, presence_snapshots, user_notes |
| W3 | threads metadata, forum_tags, pins fields, bookmarks, inbox |
| W4 | emoji/stickers/soundboard, webhooks, audit_log, moderation_cases |
| W5 | voice_states, stage_instances, scheduled_events |
| W6 | automod, reports, discover |
| W7 | applications/commands, integrations, billing/quests/inventory, profile_widgets |

---

## 13. Alignment with frontend prototype

| UI surface | Primary tables |
|------------|----------------|
| Server rail / sidebars | `servers`, `server_members`, `channels` |
| Chat / composer | `messages`, attachments, reactions |
| Member list / profile | `server_members`, `profiles`, `profile_widgets` |
| Friends / Nitro / Shop / Quests | `friendships`, `products`, `subscriptions`, `quests` |
| Create/Join server | `create_server` RPC, `invites` |
| Settings | `user_settings`, `user_connections`, `user_devices` |
| Voice stage UI | `voice_states`, `stage_instances` |
| Pins / threads / inbox | `messages.pinned`, `thread_*`, `notification_inbox_items` |
| Discover | `servers.is_discoverable`, discovery tables |

---

## 14. Explicit non-goals in-database

- Storing raw OAuth access tokens in plaintext (encrypt or external vault)  
- Storing webhook secrets selectable by PostgREST (hash + service redeem)  
- Using Postgres as the WebRTC media plane  
- Full-text search at multi-billion message scale without eventual OpenSearch/ETL  

---

**Document end.** Implement via ordered Supabase migrations in a later phase; this file is the schema contract.
