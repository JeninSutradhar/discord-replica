#!/usr/bin/env node
/**
 * Highly detailed Discord-like seed for the Supabase project.
 *
 * Usage (from repo root or apps/web):
 *   node scripts/seed-discord.mjs
 *
 * Requires apps/web/.env.local:
 *   NEXT_PUBLIC_SUPABASE_URL
 *   SUPABASE_SERVICE_ROLE_KEY
 *
 * All seeded accounts use password: 12345678
 * Emails:  <username>@seed.discord-replica.local
 */
import { createClient } from "@supabase/supabase-js";
import { readFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, ".."); // apps/web
const PASSWORD = "12345678";

function loadEnv() {
  const candidates = [
    resolve(ROOT, ".env.local"),
    resolve(ROOT, "../../.env.local"),
    resolve(process.cwd(), ".env.local"),
  ];
  for (const p of candidates) {
    if (!existsSync(p)) continue;
    for (const line of readFileSync(p, "utf8").split("\n")) {
      const t = line.trim();
      if (!t || t.startsWith("#") || !t.includes("=")) continue;
      const i = t.indexOf("=");
      const k = t.slice(0, i);
      const v = t.slice(i + 1);
      if (!process.env[k]) process.env[k] = v;
    }
    return p;
  }
  return null;
}

const envPath = loadEnv();
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  console.error("Looked for .env.local; found:", envPath ?? "(none)");
  process.exit(1);
}

const sb = createClient(url, key, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const bit = (n) => 1n << BigInt(n);
const EVERYONE =
  bit(0) |
  bit(6) |
  bit(10) |
  bit(11) |
  bit(14) |
  bit(15) |
  bit(16) |
  bit(18) |
  bit(20) |
  bit(21) |
  bit(25) |
  bit(26) |
  bit(35) |
  bit(37) |
  bit(38);
const MOD =
  EVERYONE |
  bit(1) |
  bit(2) |
  bit(4) |
  bit(13) |
  bit(17) |
  bit(22) |
  bit(23) |
  bit(24) |
  bit(27) |
  bit(40);
const ADMIN = bit(3); // ADMINISTRATOR

const uid = (n) => `a0000001-0000-4000-8000-${String(n).padStart(12, "0")}`;
const sid = (n) => `b0000001-0000-4000-8000-${String(n).padStart(12, "0")}`;
const cid = (n) => `c0000001-0000-4000-8000-${String(n).padStart(12, "0")}`;
const rid = (n) => `d0000001-0000-4000-8000-${String(n).padStart(12, "0")}`;
const mid = (n) => `e0000001-0000-4000-8000-${String(n).padStart(12, "0")}`;
const did = (n) => `f0000001-0000-4000-8000-${String(n).padStart(12, "0")}`;

const USERS = [
  {
    n: 1,
    username: "alex_rivera",
    display: "Alex Rivera",
    bio: "Building communities one channel at a time. Coffee addict.",
    pronouns: "he/him",
    accent: "#5865f2",
    status: "online",
    custom: "Shipping features 🚀",
    premium: 2,
  },
  {
    n: 2,
    username: "jordan_lee",
    display: "Jordan Lee",
    bio: "Server mod. Fair but firm. Ping me for help.",
    pronouns: "they/them",
    accent: "#57f287",
    status: "dnd",
    custom: "On duty",
    premium: 1,
  },
  {
    n: 3,
    username: "sam_chen",
    display: "Sam Chen",
    bio: "Pixel pusher. Night owl. Always down for a raid.",
    pronouns: "she/her",
    accent: "#eb459e",
    status: "online",
    custom: "Listening to lo-fi",
    premium: 2,
  },
  {
    n: 4,
    username: "morgan_blake",
    display: "Morgan Blake",
    bio: "Competitive FPS. Don't @ me during ranked.",
    pronouns: "he/him",
    accent: "#fee75c",
    status: "idle",
    custom: "AFK stretching",
    premium: 0,
  },
  {
    n: 5,
    username: "casey_nguyen",
    display: "Casey Nguyen",
    bio: "UI/UX. Figma forever. Critique welcome.",
    pronouns: "she/her",
    accent: "#ed4245",
    status: "online",
    custom: "In a design critique",
    premium: 1,
  },
  {
    n: 6,
    username: "riley_patel",
    display: "Riley Patel",
    bio: "Backend + realtime systems. Ask me about websockets.",
    pronouns: "he/him",
    accent: "#3ba55d",
    status: "online",
    custom: null,
    premium: 0,
  },
  {
    n: 7,
    username: "avery_kim",
    display: "Avery Kim",
    bio: "Music producer. Sharing stems in #music.",
    pronouns: "they/them",
    accent: "#9b59b6",
    status: "idle",
    custom: "In the studio",
    premium: 2,
  },
  {
    n: 8,
    username: "quinn_brooks",
    display: "Quinn Brooks",
    bio: "Anime + manga club host. New episode threads every Friday.",
    pronouns: "she/her",
    accent: "#3498db",
    status: "online",
    custom: "Rewatching Steins;Gate",
    premium: 0,
  },
  {
    n: 9,
    username: "taylor_reed",
    display: "Taylor Reed",
    bio: "Student / tutor. Study with me in Study Hall.",
    pronouns: "he/him",
    accent: "#1abc9c",
    status: "dnd",
    custom: "Deep work — back at 6",
    premium: 0,
  },
  {
    n: 10,
    username: "jamie_foster",
    display: "Jamie Foster",
    bio: "Memes, chaos, and wholesome vibes only.",
    pronouns: "any",
    accent: "#e67e22",
    status: "online",
    custom: "Sending GIFs",
    premium: 1,
  },
  {
    n: 11,
    username: "cameron_hayes",
    display: "Cameron Hayes",
    bio: "Event organizer. Voice chat host every Saturday.",
    pronouns: "he/him",
    accent: "#2ecc71",
    status: "online",
    custom: "Planning movie night",
    premium: 0,
  },
  {
    n: 12,
    username: "drew_santos",
    display: "Drew Santos",
    bio: "Photographer. Drop your best shots in #showcase.",
    pronouns: "he/him",
    accent: "#e91e63",
    status: "invisible",
    custom: null,
    premium: 0,
  },
  {
    n: 13,
    username: "phoenix_ortiz",
    display: "Phoenix Ortiz",
    bio: "Indie game dev. Playtesting weekends.",
    pronouns: "she/her",
    accent: "#00bcd4",
    status: "online",
    custom: "Playtesting build 0.9.2",
    premium: 2,
  },
  {
    n: 14,
    username: "sage_miller",
    display: "Sage Miller",
    bio: "Book club + writing sprints. NaNo survivor.",
    pronouns: "they/them",
    accent: "#8e44ad",
    status: "idle",
    custom: "Chapter 12 draft",
    premium: 0,
  },
  {
    n: 15,
    username: "blake_cooper",
    display: "Blake Cooper",
    bio: "New here — say hi!",
    pronouns: "he/him",
    accent: "#95a5a6",
    status: "online",
    custom: "Exploring servers",
    premium: 0,
  },
  {
    n: 16,
    username: "nova_ellis",
    display: "Nova Ellis",
    bio: "Streamer / content creator. Schedule in #announcements.",
    pronouns: "she/her",
    accent: "#ff73fa",
    status: "dnd",
    custom: "LIVE — !discord",
    premium: 2,
  },
];

function emailFor(u) {
  return `${u.username}@seed.discord-replica.local`;
}

function hoursAgo(h) {
  return new Date(Date.now() - h * 3600_000).toISOString();
}

function daysAgo(d) {
  return new Date(Date.now() - d * 86400_000).toISOString();
}

/** Fill NOT NULL columns PostgREST won't default for us. */
function msg(row) {
  return {
    type: "default",
    tts: false,
    mention_everyone: false,
    pinned: false,
    flags: 0,
    content: "",
    ...row,
  };
}

async function must(label, promise) {
  const { data, error } = await promise;
  if (error) {
    console.error(`✗ ${label}:`, error.message);
    throw error;
  }
  return data;
}

async function ensureUser(u) {
  const id = uid(u.n);
  const email = emailFor(u);
  const { data: listed } = await sb.auth.admin.listUsers({ page: 1, perPage: 200 });
  const existing = listed?.users?.find((x) => x.email === email || x.id === id);

  if (existing) {
    await sb.auth.admin.updateUserById(existing.id, {
      password: PASSWORD,
      email_confirm: true,
      user_metadata: { username: u.username, display_name: u.display },
    });
    if (existing.id !== id) {
      console.warn(`  ! ${email} exists as ${existing.id} (expected ${id}) — using existing id`);
      return existing.id;
    }
  } else {
    const { data, error } = await sb.auth.admin.createUser({
      id,
      email,
      password: PASSWORD,
      email_confirm: true,
      user_metadata: { username: u.username, display_name: u.display },
    });
    if (error) {
      // race / partial: try update by listing again
      const { data: again } = await sb.auth.admin.listUsers({ page: 1, perPage: 200 });
      const found = again?.users?.find((x) => x.email === email);
      if (!found) throw error;
      await sb.auth.admin.updateUserById(found.id, { password: PASSWORD, email_confirm: true });
      return found.id;
    }
    if (data.user?.id !== id) return data.user.id;
  }

  await must(
    `profile ${u.username}`,
    sb.from("profiles").upsert({
      id,
      username: u.username,
      display_name: u.display,
      bio: u.bio,
      pronouns: u.pronouns,
      accent_color: u.accent,
      status: u.status,
      custom_status: u.custom,
      custom_status_emoji: u.custom ? "✨" : null,
      premium_type: u.premium,
      premium_since: u.premium ? daysAgo(40 + u.n) : null,
      locale: "en-US",
      created_at: daysAgo(200 - u.n * 3),
      updated_at: new Date().toISOString(),
    }),
  );

  await must(
    `presence ${u.username}`,
    sb.from("presence_snapshots").upsert({
      user_id: id,
      status: u.status === "offline" ? "invisible" : u.status,
      custom_status: u.custom,
      activities: u.custom
        ? [{ name: "Custom Status", type: 4, state: u.custom }]
        : [],
      client_status: { web: u.status === "invisible" ? "invisible" : "online" },
      last_seen_at: hoursAgo(u.n % 5),
    }),
  );

  if (u.premium > 0) {
    await sb.from("entitlements").delete().eq("user_id", id).eq("sku", "nitro_classic");
    await sb.from("entitlements").insert({
      user_id: id,
      sku: u.premium >= 2 ? "nitro" : "nitro_classic",
      starts_at: daysAgo(30),
      ends_at: null,
    });
  }

  return id;
}

async function wipeSeedUsers() {
  // Remove prior seed accounts so fixed UUIDs can be recreated cleanly.
  const { data: listed } = await sb.auth.admin.listUsers({ page: 1, perPage: 200 });
  const emails = new Set(USERS.map(emailFor));
  for (const u of listed?.users ?? []) {
    if (u.email && emails.has(u.email)) {
      const { error } = await sb.auth.admin.deleteUser(u.id);
      if (error) console.warn("delete user", u.email, error.message);
      else console.log("  deleted", u.email);
    }
  }
}

async function seedServerNeonArcade(ids) {
  const serverId = sid(1);
  const owner = ids[0];
  await must(
    "server Neon Arcade",
    sb.from("servers").insert({
      id: serverId,
      name: "Neon Arcade",
      description:
        "Competitive + casual gaming hub. LFG, clips, tournaments, and late-night voice.",
      owner_id: owner,
      verification_level: 1,
      default_message_notifications: 1,
      explicit_content_filter: 1,
      premium_tier: 2,
      premium_subscription_count: 14,
      preferred_locale: "en-US",
      features: ["COMMUNITY", "NEWS", "DISCOVERABLE", "INVITE_SPLASH"],
      approximate_member_count: 16,
      approximate_presence_count: 9,
      is_discoverable: true,
      discovery_enabled: true,
      vanity_code: "neonarcade",
      created_at: daysAgo(180),
    }),
  );

  const roles = [
    { id: rid(1), name: "@everyone", position: 0, permissions: Number(EVERYONE), is_everyone: true, color: 0, hoist: false, mentionable: false },
    { id: rid(2), name: "Admin", position: 50, permissions: Number(ADMIN), is_everyone: false, color: 0xe74c3c, hoist: true, mentionable: true },
    { id: rid(3), name: "Moderator", position: 40, permissions: Number(MOD), is_everyone: false, color: 0x3498db, hoist: true, mentionable: true },
    { id: rid(4), name: "VIP", position: 30, permissions: Number(EVERYONE), is_everyone: false, color: 0xf1c40f, hoist: true, mentionable: false },
    { id: rid(5), name: "Gamer", position: 10, permissions: Number(EVERYONE), is_everyone: false, color: 0x9b59b6, hoist: false, mentionable: true },
  ];
  await must(
    "roles Neon",
    sb.from("server_roles").insert(roles.map((r) => ({ ...r, server_id: serverId }))),
  );

  // Categories + channels
  const channels = [
    { id: cid(1), type: "guild_category", name: "INFO", position: 0, parent_id: null, topic: null },
    { id: cid(2), type: "guild_announcement", name: "announcements", position: 1, parent_id: cid(1), topic: "Official server news & patch notes" },
    { id: cid(3), type: "guild_text", name: "rules", position: 2, parent_id: cid(1), topic: "Be kind. No spoilers without tags. No cheating." },
    { id: cid(4), type: "guild_text", name: "introductions", position: 3, parent_id: cid(1), topic: "New here? Say hi!" },
    { id: cid(5), type: "guild_category", name: "CHAT", position: 10, parent_id: null, topic: null },
    { id: cid(6), type: "guild_text", name: "general", position: 11, parent_id: cid(5), topic: "General hangout — keep it PG-13" },
    { id: cid(7), type: "guild_text", name: "memes", position: 12, parent_id: cid(5), topic: "Shitposts welcome" },
    { id: cid(8), type: "guild_text", name: "clips", position: 13, parent_id: cid(5), topic: "Share your best plays" },
    { id: cid(9), type: "guild_forum", name: "lfg", position: 14, parent_id: cid(5), topic: "Looking for group posts", default_forum_layout: 1 },
    { id: cid(10), type: "guild_category", name: "VOICE", position: 20, parent_id: null, topic: null },
    { id: cid(11), type: "guild_voice", name: "Lobby", position: 21, parent_id: cid(10), topic: null, bitrate: 64000, user_limit: 0 },
    { id: cid(12), type: "guild_voice", name: "Ranked Duo", position: 22, parent_id: cid(10), topic: null, bitrate: 96000, user_limit: 2 },
    { id: cid(13), type: "guild_stage", name: "Tournament Stage", position: 23, parent_id: cid(10), topic: "Watch parties & brackets" },
    { id: cid(14), type: "guild_category", name: "STAFF", position: 30, parent_id: null, topic: null },
    { id: cid(15), type: "guild_text", name: "mod-chat", position: 31, parent_id: cid(14), topic: "Mods only" },
  ];

  await must(
    "channels Neon",
    sb.from("channels").insert(
      channels.map((c) => ({
        ...c,
        server_id: serverId,
        nsfw: false,
        rate_limit_per_user: c.name === "memes" ? 5 : 0,
        bitrate: c.bitrate ?? null,
        user_limit: c.user_limit ?? null,
      })),
    ),
  );

  await must(
    "system channels Neon",
    sb.from("servers").update({
      system_channel_id: cid(6),
      rules_channel_id: cid(3),
      public_updates_channel_id: cid(2),
      afk_channel_id: cid(11),
      afk_timeout: 300,
    }).eq("id", serverId),
  );

  // Members: everyone joins
  const memberRows = USERS.map((u, i) => ({
    server_id: serverId,
    user_id: ids[i],
    nickname: i === 3 ? "Morgz" : i === 9 ? "MemeLord" : null,
    joined_at: daysAgo(170 - i * 4),
    premium_since: u.premium ? daysAgo(20 + i) : null,
    mute: false,
    deaf: false,
  }));
  await must("members Neon", sb.from("server_members").insert(memberRows));

  await must(
    "member roles Neon",
    sb.from("server_member_roles").insert([
      { server_id: serverId, user_id: ids[0], role_id: rid(2) },
      { server_id: serverId, user_id: ids[1], role_id: rid(3) },
      { server_id: serverId, user_id: ids[2], role_id: rid(4) },
      { server_id: serverId, user_id: ids[15], role_id: rid(4) },
      ...ids.slice(0, 12).map((user_id) => ({
        server_id: serverId,
        user_id,
        role_id: rid(5),
      })),
    ]),
  );

  await must(
    "forum tags",
    sb.from("forum_tags").insert([
      { id: mid(1), channel_id: cid(9), name: "Valorant", emoji: "🔫", moderated: false },
      { id: mid(2), channel_id: cid(9), name: "Minecraft", emoji: "⛏️", moderated: false },
      { id: mid(3), channel_id: cid(9), name: "Co-op", emoji: "🤝", moderated: false },
    ]),
  );

  await must(
    "custom emojis",
    sb.from("custom_emojis").insert([
      { id: mid(10), server_id: serverId, name: "pog", media_path: `${serverId}/pog.png`, animated: false, created_by: owner },
      { id: mid(11), server_id: serverId, name: "pepeCool", media_path: `${serverId}/pepe.png`, animated: false, created_by: ids[1] },
      { id: mid(12), server_id: serverId, name: "party", media_path: `${serverId}/party.gif`, animated: true, created_by: ids[9] },
    ]),
  );

  await must(
    "automod",
    sb.from("automod_rules").insert({
      id: mid(20),
      server_id: serverId,
      name: "Block invite spam",
      event_type: "message_send",
      trigger_type: 1,
      trigger_metadata: { keyword_filter: ["discord.gg/", "free nitro", "steamcommunity.com/gift"] },
      actions: [{ type: 1 }, { type: 2 }],
      enabled: true,
      position: 0,
    }),
  );

  await must(
    "invite neon",
    sb.from("invites").insert({
      code: "neon2026",
      server_id: serverId,
      channel_id: cid(6),
      inviter_id: owner,
      max_age: 0,
      max_uses: 0,
      uses: 3,
      temporary: false,
      expires_at: null,
    }),
  );

  // Rich message history in #general
  const generalMsgs = [
    { id: mid(100), author: ids[0], h: 72, content: "Welcome to **Neon Arcade**! Read #rules and introduce yourself in #introductions 🎮", mention: true, pinned: true },
    { id: mid(101), author: ids[1], h: 70, content: "Mod team is online — report issues with a mention or open a ticket.", pinned: false },
    { id: mid(102), author: ids[14], h: 68, content: "Hey everyone, just joined! Mostly play Valorant + Minecraft.", pinned: false },
    { id: mid(103), author: ids[9], h: 67, content: "Welcome @blake_cooper! Peak hours are 8–12pm PT.", pinned: false },
    { id: mid(104), author: ids[3], h: 50, content: "Anyone up for ranked tonight?", pinned: false },
    { id: mid(105), author: ids[2], h: 49, content: "I'm down after 9. Need a second duelists.", pinned: false },
    { id: mid(106), author: ids[4], h: 48, content: "Dropping this vibe: https://media.giphy.com/media/l0MYt5jPR6QX5pnqM/giphy.gif", pinned: false },
    { id: mid(107), author: ids[12], h: 30, content: "New playtest build is up — feedback in #clips please.", pinned: false },
    { id: mid(108), author: ids[5], h: 28, content: "Realtime voice latency looking good on LiveKit tonight 👀", pinned: false },
    { id: mid(109), author: ids[10], h: 20, content: "Movie night Saturday 8pm in Tournament Stage — voting in reactions.", pinned: false },
    { id: mid(110), author: ids[7], h: 18, content: "Also anime club moved to Friday — no spoilers without tags!", pinned: false },
    { id: mid(111), author: ids[15], h: 6, content: "Going live in 10 — hop in Lobby voice if you want to hang!", pinned: false },
    { id: mid(112), author: ids[0], h: 5, content: "@everyone Server boost goal: Level 3. Thanks for the support 💜", mention: true, pinned: false },
    { id: mid(113), author: ids[9], h: 2, content: "https://media2.giphy.com/media/3o7aCTPPm4OHfRLSH6/giphy.gif", pinned: false },
    { id: mid(114), author: ids[6], h: 1, content: "Posted a new track in Design Collective too — cross-server plug 😄", pinned: false },
  ];

  await must(
    "messages general",
    sb.from("messages").insert(
      generalMsgs.map((m) =>
        msg({
          id: m.id,
          channel_id: cid(6),
          author_id: m.author,
          content: m.content,
          mention_everyone: !!m.mention,
          pinned: !!m.pinned,
          pinned_at: m.pinned ? hoursAgo(m.h) : null,
          pinned_by: m.pinned ? owner : null,
          created_at: hoursAgo(m.h),
        }),
      ),
    ),
  );

  await must(
    "reactions",
    sb.from("message_reactions").insert([
      { message_id: mid(100), user_id: ids[1], emoji_name: "🔥" },
      { message_id: mid(100), user_id: ids[2], emoji_name: "🔥" },
      { message_id: mid(100), user_id: ids[9], emoji_name: "🎉" },
      { message_id: mid(109), user_id: ids[0], emoji_name: "👍" },
      { message_id: mid(109), user_id: ids[2], emoji_name: "👍" },
      { message_id: mid(109), user_id: ids[7], emoji_name: "🎬" },
      { message_id: mid(104), user_id: ids[2], emoji_name: "✋" },
      { message_id: mid(112), user_id: ids[15], emoji_name: "💜" },
    ]),
  );

  // Replies
  await must(
    "reply msg",
    sb.from("messages").insert(
      msg({
        id: mid(115),
        channel_id: cid(6),
        author_id: ids[14],
        type: "reply",
        content: "Thanks! Excited to climb with you all.",
        reply_to_id: mid(103),
        created_at: hoursAgo(66),
      }),
    ),
  );

  await must(
    "announcement msgs",
    sb.from("messages").insert([
      {
        id: mid(120),
        channel_id: cid(2),
        author_id: owner,
        type: "default",
        content: "**Patch 2026.8** — Voice channels now run on LiveKit. Join Lobby and test!",
        pinned: true,
        pinned_at: daysAgo(3),
        pinned_by: owner,
        created_at: daysAgo(3),
      },
      {
        id: mid(121),
        channel_id: cid(3),
        author_id: ids[1],
        type: "default",
        content:
          "1. Be respectful\n2. No hate speech\n3. No spoilers without tags\n4. No cheating / account selling\n5. Staff decisions are final",
        pinned: true,
        pinned_at: daysAgo(100),
        pinned_by: ids[1],
        created_at: daysAgo(100),
      },
    ].map(msg)),
  );

  await must(
    "memes msgs",
    sb.from("messages").insert([
      { id: mid(130), channel_id: cid(7), author_id: ids[9], type: "default", content: "When the spike is planted and you're the only one alive:", created_at: hoursAgo(12) },
      { id: mid(131), channel_id: cid(7), author_id: ids[9], type: "default", content: "https://media.giphy.com/media/111ebonMs90YLu/giphy.gif", created_at: hoursAgo(11.9) },
      { id: mid(132), channel_id: cid(8), author_id: ids[3], type: "default", content: "Insane ace clip incoming (imagine attachment here)", created_at: hoursAgo(8) },
    ].map(msg)),
  );

  // Thread under general
  await must(
    "thread channel",
    sb.from("channels").insert({
      id: cid(50),
      server_id: serverId,
      type: "public_thread",
      name: "saturday-movie-picks",
      parent_id: cid(6),
      position: 0,
      topic: "Thread: movie night votes",
    }),
  );
  await must(
    "thread meta",
    sb.from("thread_metadata").insert({
      channel_id: cid(50),
      archived: false,
      locked: false,
      invitable: true,
      auto_archive_duration: 1440,
      create_timestamp: hoursAgo(19),
    }),
  );
  await must(
    "thread members",
    sb.from("thread_members").insert([
      { thread_id: cid(50), user_id: ids[10], join_timestamp: hoursAgo(19) },
      { thread_id: cid(50), user_id: ids[0], join_timestamp: hoursAgo(18) },
      { thread_id: cid(50), user_id: ids[7], join_timestamp: hoursAgo(17) },
    ]),
  );
  await must(
    "thread msgs",
    sb.from("messages").insert([
      { id: mid(140), channel_id: cid(50), author_id: ids[10], type: "default", content: "Options: Dune 2, Everything Everywhere, Spider-Verse. React to vote!", created_at: hoursAgo(19) },
      { id: mid(141), channel_id: cid(50), author_id: ids[7], type: "default", content: "Spider-Verse all the way", created_at: hoursAgo(17) },
    ].map(msg)),
  );

  await sb.from("channels").update({ last_message_id: mid(114) }).eq("id", cid(6));
  await sb.from("channels").update({ last_message_id: mid(120) }).eq("id", cid(2));

  await must(
    "read states",
    sb.from("channel_read_states").upsert(
      ids.slice(0, 8).map((user_id, i) => ({
        user_id,
        channel_id: cid(6),
        last_read_message_id: i < 4 ? mid(114) : mid(110),
        mention_count: i >= 4 ? 1 : 0,
      })),
    ),
  );

  // discovery category link
  const { data: cats } = await sb.from("discovery_categories").select("id").limit(2);
  if (cats?.length) {
    await sb.from("server_discovery_categories").upsert(
      cats.map((c, i) => ({ server_id: serverId, category_id: c.id, position: i })),
    );
  }

  return serverId;
}

async function seedServerDesign(ids) {
  const serverId = sid(2);
  const owner = ids[4]; // casey
  await must(
    "server Design",
    sb.from("servers").insert({
      id: serverId,
      name: "Design Collective",
      description: "Critique, portfolios, Figma tips, and creative collabs.",
      owner_id: owner,
      verification_level: 2,
      premium_tier: 1,
      premium_subscription_count: 5,
      features: ["COMMUNITY", "DISCOVERABLE"],
      approximate_member_count: 10,
      approximate_presence_count: 4,
      is_discoverable: true,
      discovery_enabled: true,
      created_at: daysAgo(90),
    }),
  );

  await must(
    "roles Design",
    sb.from("server_roles").insert([
      { id: rid(21), server_id: serverId, name: "@everyone", position: 0, permissions: Number(EVERYONE), is_everyone: true, color: 0, hoist: false, mentionable: false },
      { id: rid(22), server_id: serverId, name: "Curator", position: 20, permissions: Number(MOD), is_everyone: false, color: 0x9b59b6, hoist: true, mentionable: true },
    ]),
  );

  const ch = [
    { id: cid(201), type: "guild_category", name: "STUDIO", position: 0 },
    { id: cid(202), type: "guild_text", name: "general", position: 1, parent_id: cid(201), topic: "Design chat" },
    { id: cid(203), type: "guild_text", name: "critique", position: 2, parent_id: cid(201), topic: "Post work → get feedback" },
    { id: cid(204), type: "guild_text", name: "resources", position: 3, parent_id: cid(201), topic: "Fonts, kits, inspiration" },
    { id: cid(205), type: "guild_voice", name: "Collab Room", position: 4, parent_id: cid(201), bitrate: 64000 },
  ];
  await must(
    "channels Design",
    sb.from("channels").insert(ch.map((c) => ({ ...c, server_id: serverId }))),
  );
  await sb.from("servers").update({ system_channel_id: cid(202) }).eq("id", serverId);

  const members = [0, 2, 4, 5, 6, 7, 9, 12, 13, 14].map((i) => ({
    server_id: serverId,
    user_id: ids[i],
    joined_at: daysAgo(80 - i),
  }));
  await must("members Design", sb.from("server_members").insert(members));
  await must(
    "member roles Design",
    sb.from("server_member_roles").insert([
      { server_id: serverId, user_id: owner, role_id: rid(22) },
      { server_id: serverId, user_id: ids[2], role_id: rid(22) },
    ]),
  );

  await must(
    "msgs Design",
    sb.from("messages").insert([
      { id: mid(200), channel_id: cid(202), author_id: owner, type: "default", content: "Welcome to Design Collective — share WIPs in #critique!", created_at: daysAgo(70), pinned: true, pinned_at: daysAgo(70), pinned_by: owner },
      { id: mid(201), channel_id: cid(203), author_id: ids[2], type: "default", content: "Would love eyes on this landing hero hierarchy — too much weight on CTA?", created_at: hoursAgo(40) },
      { id: mid(202), channel_id: cid(203), author_id: owner, type: "reply", content: "Try more breathing room under the headline; CTA can sit lower.", created_at: hoursAgo(38), reply_to_id: mid(201) },
      { id: mid(203), channel_id: cid(204), author_id: ids[6], type: "default", content: "Free texture pack dump: https://www.figma.com/community", created_at: hoursAgo(15) },
    ].map(msg)),
  );

  await must(
    "invite design",
    sb.from("invites").insert({
      code: "designlab",
      server_id: serverId,
      channel_id: cid(202),
      inviter_id: owner,
      max_age: 0,
      max_uses: 0,
    }),
  );
}

async function seedServerStudy(ids) {
  const serverId = sid(3);
  const owner = ids[8];
  await must(
    "server Study",
    sb.from("servers").insert({
      id: serverId,
      name: "Study Hall",
      description: "Quiet focus rooms, accountability buddies, and exam prep.",
      owner_id: owner,
      verification_level: 2,
      features: ["COMMUNITY"],
      approximate_member_count: 8,
      is_discoverable: false,
      created_at: daysAgo(60),
    }),
  );
  await must(
    "roles Study",
    sb.from("server_roles").insert([
      { id: rid(31), server_id: serverId, name: "@everyone", position: 0, permissions: Number(EVERYONE), is_everyone: true, color: 0, hoist: false, mentionable: false },
      { id: rid(32), server_id: serverId, name: "Tutor", position: 15, permissions: Number(MOD), is_everyone: false, color: 0x1abc9c, hoist: true, mentionable: true },
    ]),
  );
  await must(
    "channels Study",
    sb.from("channels").insert([
      { id: cid(301), server_id: serverId, type: "guild_category", name: "ACADEMICS", position: 0 },
      { id: cid(302), server_id: serverId, type: "guild_text", name: "general", position: 1, parent_id: cid(301), topic: "Announcements & check-ins" },
      { id: cid(303), server_id: serverId, type: "guild_text", name: "accountability", position: 2, parent_id: cid(301), topic: "Daily goals" },
      { id: cid(304), server_id: serverId, type: "guild_voice", name: "Silent Study", position: 3, parent_id: cid(301), bitrate: 32000, user_limit: 12 },
      { id: cid(305), server_id: serverId, type: "guild_voice", name: "Group Review", position: 4, parent_id: cid(301), bitrate: 64000 },
    ]),
  );
  await sb.from("servers").update({ system_channel_id: cid(302) }).eq("id", serverId);
  await must(
    "members Study",
    sb.from("server_members").insert(
      [8, 0, 1, 5, 9, 13, 14, 4].map((i) => ({
        server_id: serverId,
        user_id: ids[i],
        joined_at: daysAgo(50 - i),
      })),
    ),
  );
  await must(
    "member roles Study",
    sb.from("server_member_roles").insert([{ server_id: serverId, user_id: owner, role_id: rid(32) }]),
  );
  await must(
    "msgs Study",
    sb.from("messages").insert([
      { id: mid(300), channel_id: cid(302), author_id: owner, type: "default", content: "Pomodoro blocks start at the top of every hour. Cameras optional.", created_at: daysAgo(40) },
      { id: mid(301), channel_id: cid(303), author_id: ids[13], type: "default", content: "Today: 2k words + cite cleanup. Check in at noon.", created_at: hoursAgo(9) },
      { id: mid(302), channel_id: cid(303), author_id: ids[5], type: "default", content: "Algo practice set — 5 mediums. Join Group Review if stuck.", created_at: hoursAgo(7) },
    ].map(msg)),
  );
}

async function seedServerLounge(ids) {
  const serverId = sid(4);
  const owner = ids[10];
  await must(
    "server Lounge",
    sb.from("servers").insert({
      id: serverId,
      name: "Midnight Lounge",
      description: "Late-night hangs, music, and chill voice.",
      owner_id: owner,
      features: ["COMMUNITY", "DISCOVERABLE"],
      approximate_member_count: 12,
      approximate_presence_count: 6,
      is_discoverable: true,
      discovery_enabled: true,
      premium_tier: 0,
      created_at: daysAgo(40),
    }),
  );
  await must(
    "roles Lounge",
    sb.from("server_roles").insert([
      { id: rid(41), server_id: serverId, name: "@everyone", position: 0, permissions: Number(EVERYONE), is_everyone: true, color: 0, hoist: false, mentionable: false },
      { id: rid(42), server_id: serverId, name: "Host", position: 20, permissions: Number(MOD), is_everyone: false, color: 0xe67e22, hoist: true, mentionable: true },
    ]),
  );
  await must(
    "channels Lounge",
    sb.from("channels").insert([
      { id: cid(401), server_id: serverId, type: "guild_category", name: "LOUNGE", position: 0 },
      { id: cid(402), server_id: serverId, type: "guild_text", name: "general", position: 1, parent_id: cid(401), topic: "Night owls unite" },
      { id: cid(403), server_id: serverId, type: "guild_text", name: "music", position: 2, parent_id: cid(401), topic: "Share tracks" },
      { id: cid(404), server_id: serverId, type: "guild_voice", name: "Chill Couch", position: 3, parent_id: cid(401), bitrate: 96000 },
      { id: cid(405), server_id: serverId, type: "guild_voice", name: "Karaoke", position: 4, parent_id: cid(401), bitrate: 128000, user_limit: 8 },
    ]),
  );
  await sb.from("servers").update({ system_channel_id: cid(402) }).eq("id", serverId);
  await must(
    "members Lounge",
    sb.from("server_members").insert(
      USERS.map((_, i) => ({
        server_id: serverId,
        user_id: ids[i],
        joined_at: daysAgo(35 - (i % 10)),
      })).slice(0, 12),
    ),
  );
  await must(
    "member roles Lounge",
    sb.from("server_member_roles").insert([
      { server_id: serverId, user_id: owner, role_id: rid(42) },
      { server_id: serverId, user_id: ids[6], role_id: rid(42) },
    ]),
  );
  await must(
    "msgs Lounge",
    sb.from("messages").insert([
      { id: mid(400), channel_id: cid(402), author_id: owner, type: "default", content: "Welcome to Midnight Lounge — keep the vibes cozy.", created_at: daysAgo(30) },
      { id: mid(401), channel_id: cid(403), author_id: ids[6], type: "default", content: "New beat drop — link in bio (kidding). Stream: https://open.spotify.com/", created_at: hoursAgo(4) },
      { id: mid(402), channel_id: cid(402), author_id: ids[9], type: "default", content: "Who's still awake?", created_at: hoursAgo(1) },
      { id: mid(403), channel_id: cid(402), author_id: ids[15], type: "default", content: "Me — winding down after stream.", created_at: hoursAgo(0.8) },
    ].map(msg)),
  );
  await must(
    "invite lounge",
    sb.from("invites").insert({
      code: "midnight",
      server_id: serverId,
      channel_id: cid(402),
      inviter_id: owner,
      max_age: 0,
      max_uses: 0,
    }),
  );
}

async function seedSocial(ids) {
  // Friendships (ordered pairs user_a < user_b for some schemas — check)
  // From schema: user_a, user_b, status, requested_by — need to check constraint
  const pairs = [
    [0, 1, "accepted"],
    [0, 2, "accepted"],
    [0, 9, "accepted"],
    [2, 4, "accepted"],
    [3, 9, "accepted"],
    [5, 8, "accepted"],
    [6, 15, "accepted"],
    [7, 10, "accepted"],
    [0, 14, "pending"],
    [4, 12, "pending"],
  ];

  for (const [i, j, status] of pairs) {
    const a = ids[i];
    const b = ids[j];
    const user_a = a < b ? a : b;
    const user_b = a < b ? b : a;
    await sb.from("friendships").delete().eq("user_a", user_a).eq("user_b", user_b);
    const { error } = await sb.from("friendships").insert({
      user_a,
      user_b,
      status,
      requested_by: ids[i],
      created_at: daysAgo(20),
      updated_at: daysAgo(status === "accepted" ? 18 : 1),
    });
    if (error) console.warn("friendship", i, j, error.message);
  }

  // DMs via direct insert (service role)
  const dmPairs = [
    [0, 1, did(1)],
    [0, 2, did(2)],
    [2, 4, did(3)],
    [9, 10, did(4)],
  ];
  for (const [i, j, dmId] of dmPairs) {
    const a = ids[i] < ids[j] ? ids[i] : ids[j];
    const b = ids[i] < ids[j] ? ids[j] : ids[i];
    await sb.from("dm_channel_pairs").delete().eq("user_a", a).eq("user_b", b);
    await sb.from("dm_channels").delete().eq("id", dmId);
    await must(
      `dm ${dmId}`,
      sb.from("dm_channels").insert({ id: dmId, is_group: false, owner_id: ids[i] }),
    );
    await must(
      `dm parts ${dmId}`,
      sb.from("dm_participants").insert([
        { dm_channel_id: dmId, user_id: ids[i] },
        { dm_channel_id: dmId, user_id: ids[j] },
      ]),
    );
    await must(
      `dm pair ${dmId}`,
      sb.from("dm_channel_pairs").insert({ user_a: a, user_b: b, dm_channel_id: dmId }),
    );
  }

  await must(
    "dm messages",
    sb.from("dm_messages").insert([
      { id: mid(500), dm_channel_id: did(1), author_id: ids[0], content: "Hey Jordan — can you cover mod queue tomorrow?", created_at: hoursAgo(26) },
      { id: mid(501), dm_channel_id: did(1), author_id: ids[1], content: "Yep, I've got it from 4–10.", created_at: hoursAgo(25) },
      { id: mid(502), dm_channel_id: did(2), author_id: ids[2], content: "That GIF in #general was chef's kiss", created_at: hoursAgo(10) },
      { id: mid(503), dm_channel_id: did(2), author_id: ids[0], content: "Jamie never misses 😂", created_at: hoursAgo(9) },
      { id: mid(504), dm_channel_id: did(3), author_id: ids[4], content: "Critique notes sent — check #critique", created_at: hoursAgo(36) },
      { id: mid(505), dm_channel_id: did(4), author_id: ids[9], content: "Karaoke tonight??", created_at: hoursAgo(3) },
      { id: mid(506), dm_channel_id: did(4), author_id: ids[10], content: "Bring it. Chill Couch first though.", created_at: hoursAgo(2.5) },
    ]),
  );

  // Group DM
  const gdm = did(5);
  await sb.from("dm_channels").delete().eq("id", gdm);
  await must(
    "group dm",
    sb.from("dm_channels").insert({
      id: gdm,
      is_group: true,
      name: "Friday Crew",
      owner_id: ids[0],
    }),
  );
  await must(
    "group parts",
    sb.from("dm_participants").insert(
      [0, 2, 9, 10].map((i) => ({ dm_channel_id: gdm, user_id: ids[i] })),
    ),
  );
  await must(
    "group msgs",
    sb.from("dm_messages").insert([
      { id: mid(510), dm_channel_id: gdm, author_id: ids[0], content: "Friday plans: Neon Arcade movie night → Lounge karaoke.", created_at: hoursAgo(14) },
      { id: mid(511), dm_channel_id: gdm, author_id: ids[9], content: "I'm bringing snacks energy only", created_at: hoursAgo(13) },
    ]),
  );

  // Notes + widgets
  await sb.from("user_notes").upsert({
    author_id: ids[0],
    target_id: ids[1],
    note: "Reliable mod — prefers async reports.",
  });
  await sb.from("user_notes").upsert({
    author_id: ids[0],
    target_id: ids[9],
    note: "Meme supplier. Good vibes.",
  });

  await sb.from("profile_widgets").delete().in("user_id", [ids[0], ids[2], ids[15]]);
  await must(
    "widgets",
    sb.from("profile_widgets").insert([
      { user_id: ids[0], type: "custom", title: "Favorite game", position: 0, payload: { game: "Valorant" } },
      { user_id: ids[0], type: "custom", title: "Games I like", position: 1, payload: { games: ["Minecraft", "Hades"] } },
      { user_id: ids[2], type: "custom", title: "Games in rotation", position: 0, payload: { games: ["Overwatch", "Baldur's Gate"] } },
      { user_id: ids[15], type: "custom", title: "Want to play", position: 0, payload: { game: "Sea of Thieves" } },
    ]),
  );

  await must(
    "inbox",
    sb.from("notification_inbox_items").insert([
      {
        id: mid(600),
        user_id: ids[14],
        category: "mention",
        title: "Mentioned in Neon Arcade",
        body: "Alex Rivera mentioned @everyone in #general",
        reference: { server_id: sid(1), channel_id: cid(6), message_id: mid(112) },
        read_at: null,
        created_at: hoursAgo(5),
      },
    ]),
  );
}

async function wipeSeedServers() {
  const ids = [1, 2, 3, 4].map(sid);
  await sb.from("content_reports").delete().in("server_id", ids);
  const { error } = await sb.from("servers").delete().in("id", ids);
  if (error) console.warn("wipe servers:", error.message);
}

async function main() {
  console.log("🌱 Discord seed starting…");
  console.log("   env:", envPath);
  console.log("   password for all users:", PASSWORD);

  console.log("  wiping previous seed servers…");
  await wipeSeedServers();
  console.log("  wiping previous seed users…");
  await wipeSeedUsers();

  const ids = [];
  for (const u of USERS) {
    process.stdout.write(`  user ${u.username}… `);
    const id = await ensureUser(u);
    ids.push(id);
    console.log("ok");
  }

  console.log("  seeding Neon Arcade…");
  await seedServerNeonArcade(ids);
  console.log("  seeding Design Collective…");
  await seedServerDesign(ids);
  console.log("  seeding Study Hall…");
  await seedServerStudy(ids);
  console.log("  seeding Midnight Lounge…");
  await seedServerLounge(ids);
  console.log("  seeding social graph / DMs…");
  await seedSocial(ids);

  console.log("\n✅ Seed complete.\n");
  console.log("Login with any of these (password: 12345678):\n");
  for (const u of USERS) {
    console.log(`  ${emailFor(u).padEnd(42)}  ${u.display}`);
  }
  console.log("\nInvite codes: neon2026 | designlab | midnight");
  console.log("Discoverable: Neon Arcade, Design Collective, Midnight Lounge");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
