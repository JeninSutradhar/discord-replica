export type Status = "online" | "idle" | "dnd" | "offline";

export type User = {
  id: string;
  name: string;
  avatar: string;
  color?: string;
  status: Status;
  tag?: { label: string; kind: "bot" | "badge" };
  activity?: string;
  bio?: string;
  banner?: string;
  memberSince?: string;
};

export type Message = {
  id: string;
  authorId: string;
  time: string;
  content?: string;
  image?: string;
  embed?: { title: string; url?: string; description: string };
  reactions?: { emoji: string; count: number; me?: boolean }[];
  reply?: { authorId: string; text: string };
  dayDivider?: string;
};

export type Channel = {
  id: string;
  name: string;
  kind: "text" | "announcement" | "voice" | "forum";
  emoji?: string;
  topic?: string;
  unread?: number;
  isNew?: boolean;
};

export type ChannelGroup = { id: string; name: string; channels: Channel[] };

export type Server = {
  id: string;
  name: string;
  icon: string;
  short: string;
  color: string;
  badge?: number;
  boostGoal?: { current: number; target: number };
  groups: ChannelGroup[];
  messages: Record<string, Message[]>;
  memberGroups: { name: string; userIds: string[] }[];
};

const av = (seed: string) =>
  `https://api.dicebear.com/9.x/thumbs/svg?seed=${encodeURIComponent(seed)}&radius=50`;

export const users: Record<string, User> = {
  me: {
    id: "me",
    name: "VIXITRI",
    avatar: av("vixitri"),
    status: "online",
    activity: "have a plan to kill everyo...",
    bio: "have a plan to kill everyone i meet",
    memberSince: "Jan 3, 2022",
  },
  monarch: {
    id: "monarch",
    name: "ʟᴇᴠᴇʟɪɴɢ 그림자 군주",
    avatar: av("shadow-monarch"),
    color: "#c0a3ff",
    status: "dnd",
    tag: { label: "SOLO", kind: "badge" },
    bio: "Shadow Monarch",
    banner: "#8b5cf6",
    memberSince: "Jan 3, 2022",
  },
  dev: {
    id: "dev",
    name: "dev",
    avatar: av("dev-praveen"),
    color: "#5865f2",
    status: "online",
    bio: "MERN & LAMP Mentor",
  },
  giant: {
    id: "giant",
    name: "GiantofUs",
    avatar: av("giantofus"),
    color: "#f2f3f5",
    status: "idle",
    tag: { label: "Developer", kind: "bot" },
  },
  whunder: {
    id: "whunder",
    name: "OtherWhunder",
    avatar: av("otherwhunder"),
    color: "#00a8fc",
    status: "online",
  },
  hx: {
    id: "hx",
    name: "HX姐姐_TG@wwq50hx",
    avatar: av("hx-jiejie"),
    color: "#f47fff",
    status: "offline",
  },
  marek: {
    id: "marek",
    name: "! Marek",
    avatar: av("marek"),
    color: "#f0b232",
    status: "idle",
    tag: { label: "PUMP", kind: "badge" },
    activity: "Prediction markets with casino me...",
  },
  praveen: {
    id: "praveen",
    name: "Praveen",
    avatar: av("praveen"),
    color: "#3ba55d",
    status: "idle",
    tag: { label: "MLH", kind: "badge" },
    activity: "MERN & LAMP Mentor",
  },
  andrew: { id: "andrew", name: "!Andrew", avatar: av("andrew"), status: "idle" },
  presto: { id: "presto", name: "#Presto#", avatar: av("presto"), status: "online" },
  lumiere: { id: "lumiere", name: "0xLumiere", avatar: av("lumiere"), status: "online" },
  seven: { id: "seven", name: "771188", avatar: av("771188"), status: "online" },
  abhijeet: {
    id: "abhijeet",
    name: "Abhijeet",
    avatar: av("abhijeet"),
    status: "idle",
    tag: { label: "OSRE", kind: "badge" },
  },
  abijith: { id: "abijith", name: "AbijithMV", avatar: av("abijith"), status: "online" },
  adhil: {
    id: "adhil",
    name: "AdhilRoshan",
    avatar: av("adhil"),
    status: "online",
    tag: { label: "Zed", kind: "badge" },
  },
  aditi: { id: "aditi", name: "Aditi", avatar: av("aditi"), status: "idle" },
  alexander: {
    id: "alexander",
    name: "Alexander",
    avatar: av("alexander"),
    status: "online",
    tag: { label: "FORT", kind: "badge" },
  },
  ali: {
    id: "ali",
    name: "ali_kunda",
    avatar: av("ali-kunda"),
    status: "online",
    activity: "Call of Duty®",
  },
  andd: {
    id: "andd",
    name: "andd",
    avatar: av("andd"),
    status: "dnd",
    tag: { label: "AI", kind: "badge" },
  },
  anish: { id: "anish", name: "AnishPras", avatar: av("anish"), status: "idle" },
  carl: {
    id: "carl",
    name: "Carl-bot",
    avatar: av("carl-bot"),
    status: "online",
    tag: { label: "APP", kind: "bot" },
    activity: "/help | carl.gg",
  },
  lemon: {
    id: "lemon",
    name: "Lemon",
    avatar: av("lemon"),
    status: "online",
    tag: { label: "AVNG", kind: "badge" },
  },
  maki: {
    id: "maki",
    name: "Maki",
    avatar: av("maki"),
    status: "online",
    tag: { label: "APP", kind: "bot" },
    activity: "/help • Maki.gg",
  },
  venki: { id: "venki", name: "Venki", avatar: av("venki"), status: "idle" },
  steph: {
    id: "steph",
    name: "Steph Curry glazer",
    avatar: av("steph"),
    status: "online",
    tag: { label: "Femboy", kind: "badge" },
    activity: "professional larper",
  },
  vanguard: { id: "vanguard", name: "VANGUARD Main", avatar: av("vanguard"), status: "offline" },
  awo: { id: "awo", name: "Anti-World Order", avatar: av("awo"), status: "online" },
  spookie: { id: "spookie", name: "Spookie86", avatar: av("spookie"), status: "idle" },
  deleted: {
    id: "deleted",
    name: "deleted_user_6be1c86af4ec",
    avatar: av("deleted-user"),
    status: "offline",
  },
};

export const dmList: { id: string; userId: string; group?: { count: number } }[] = [
  { id: "dm-monarch", userId: "monarch" },
  { id: "dm-deleted", userId: "deleted" },
  { id: "dm-carl", userId: "carl" },
  { id: "dm-lemon", userId: "lemon" },
  { id: "dm-maki", userId: "maki" },
  { id: "dm-venki", userId: "venki" },
  { id: "dm-steph", userId: "steph" },
  { id: "dm-vanguard", userId: "vanguard" },
  { id: "dm-awo", userId: "awo" },
  { id: "dm-spookie", userId: "spookie" },
];

export const dmMessages: Record<string, Message[]> = {
  "dm-monarch": [
    { id: "m1", authorId: "monarch", time: "1/9/26, 3:44 PM", content: "I tried it" },
    {
      id: "m2",
      authorId: "monarch",
      time: "1/9/26, 3:45 PM",
      content: "But it makes me look like a kid",
    },
    {
      id: "m3",
      authorId: "me",
      time: "1/9/26, 3:51 PM",
      content: "HELLYEA",
      reply: { authorId: "monarch", text: "deal?" },
    },
    {
      id: "m4",
      authorId: "monarch",
      time: "1/9/26, 6:58 PM",
      content: "Obvvvv",
      reply: { authorId: "me", text: "But it makes me look like a kid" },
    },
    {
      id: "m5",
      authorId: "monarch",
      time: "1/9/26, 6:59 PM",
      content: "YAYAYAYA",
      reply: { authorId: "me", text: "HELLYEA" },
    },
    {
      id: "m6",
      authorId: "me",
      time: "1/9/26, 7:55 PM",
      image:
        "https://images.unsplash.com/photo-1518005020951-eccb494ad742?auto=format&fit=crop&w=1200&q=70",
    },
  ],
  "dm-carl": [
    {
      id: "c1",
      authorId: "carl",
      time: "2/2/26, 11:02 AM",
      content: "Hey! Use `/help` to see everything I can do.",
    },
  ],
  "dm-lemon": [
    { id: "l1", authorId: "lemon", time: "3/12/26, 9:14 PM", content: "you up for ranked later?" },
  ],
  "dm-maki": [
    {
      id: "k1",
      authorId: "maki",
      time: "3/14/26, 4:20 PM",
      content: "Moderation logs are enabled.",
    },
  ],
  "dm-venki": [
    { id: "v1", authorId: "venki", time: "4/1/26, 1:05 PM", content: "sent you the files" },
  ],
  "dm-steph": [
    { id: "s1", authorId: "steph", time: "4/8/26, 8:31 PM", content: "he's cooking again 🔥" },
  ],
  "dm-vanguard": [{ id: "g1", authorId: "vanguard", time: "5/2/26, 10:00 AM", content: "gg" }],
  "dm-awo": [{ id: "a1", authorId: "awo", time: "5/9/26, 6:45 PM", content: "meeting at 9" }],
  "dm-spookie": [
    { id: "p1", authorId: "spookie", time: "6/1/26, 2:12 AM", content: "spooky szn soon" },
  ],
  "dm-deleted": [{ id: "d1", authorId: "deleted", time: "1/1/26, 12:00 AM", content: "..." }],
};

export const servers: Server[] = [
  {
    id: "dnc",
    name: "Design & Code",
    icon: av("design-and-code"),
    short: "D&C",
    color: "#5865f2",
    badge: 4,
    groups: [
      {
        id: "info",
        name: "Information",
        channels: [
          { id: "roles", name: "roles", kind: "text", emoji: "🎭" },
          { id: "announcements", name: "announcements", kind: "announcement", emoji: "📢" },
          { id: "opportunities", name: "opportunities", kind: "announcement", emoji: "💼" },
          { id: "socials", name: "socials", kind: "announcement", emoji: "😎" },
          { id: "youtube", name: "youtube", kind: "announcement", emoji: "🎬" },
          { id: "github-org", name: "github-org", kind: "announcement", emoji: "🚩" },
        ],
      },
      {
        id: "general",
        name: "General",
        channels: [
          { id: "welcome", name: "welcome", kind: "text", emoji: "👋", unread: 3 },
          {
            id: "introduce-yourself",
            name: "introduce-yourself",
            kind: "text",
            emoji: "😊",
            unread: 3,
          },
          { id: "general-discussion", name: "general-discussion", kind: "text", emoji: "💬" },
          {
            id: "hiring-or-seeking",
            name: "hiring-or-seeking",
            kind: "forum",
            emoji: "💼",
            isNew: true,
          },
          {
            id: "design-showcase",
            name: "design-showcase",
            kind: "text",
            emoji: "🚀",
            topic: "Share your design related work here.",
          },
          { id: "resources", name: "resources", kind: "text", emoji: "📚" },
          { id: "voice-lounge", name: "Lounge", kind: "voice" },
        ],
      },
    ],
    messages: {
      "design-showcase": [
        {
          id: "ds1",
          authorId: "dev",
          time: "2/13/26, 11:12 PM",
          dayDivider: "February 13, 2026",
          content: "zyrustudio - https://zyrustudio.in/",
          embed: {
            title: "Zyru Studio — Creative Web Studio",
            url: "https://zyrustudio.in/",
            description:
              "We design and build immersive, Awwwards-level digital experiences for bold brands.",
          },
        },
        {
          id: "ds2",
          authorId: "giant",
          time: "3/2/26, 3:07 AM",
          dayDivider: "March 2, 2026",
          content: `U.S.-Based Freelance & Tech Account Support for Global Developers

I provide professional support to developers across Asia, Europe, Ukraine, Serbia, and worldwide who want to grow their presence on international platforms.

Services Offered:
• Upwork profile setup guidance & optimization
• Freelancer account setup support
• LinkedIn profile optimization & recovery assistance
• Toptal application guidance
• Account recovery assistance (legitimate cases only)
• Interview preparation & mock interview support
• U.S.-based collaboration support for remote opportunities
• Guidance on KYC compliance requirements
• Remote job preparation & onboarding support
• Professional consultation for global developers`,
          reactions: [{ emoji: "🔥", count: 4 }],
        },
      ],
      welcome: [
        {
          id: "w1",
          authorId: "praveen",
          time: "3/4/26, 10:11 AM",
          dayDivider: "March 4, 2026",
          content: "Welcome to Design & Code! Read the rules and grab your roles 🎭",
          reactions: [{ emoji: "👋", count: 12, me: true }],
        },
      ],
      "general-discussion": [
        {
          id: "gd1",
          authorId: "lumiere",
          time: "3/9/26, 7:44 PM",
          dayDivider: "March 9, 2026",
          content: "anyone here using tailwind v4 yet?",
        },
        {
          id: "gd2",
          authorId: "adhil",
          time: "3/9/26, 7:46 PM",
          content: "yeah, css-first config is so much nicer",
        },
        {
          id: "gd3",
          authorId: "aditi",
          time: "3/9/26, 7:51 PM",
          content: "took me a day to migrate, worth it",
        },
      ],
    },
    memberGroups: [
      { name: "Community Friends", userIds: ["praveen"] },
      {
        name: "Community",
        userIds: [
          "marek",
          "andrew",
          "presto",
          "lumiere",
          "seven",
          "abhijeet",
          "abijith",
          "adhil",
          "aditi",
          "alexander",
          "ali",
          "andd",
          "anish",
        ],
      },
    ],
  },
  {
    id: "toilet",
    name: "ToiletNodes",
    icon: av("toiletnodes"),
    short: "TN",
    color: "#eb459e",
    badge: 127,
    groups: [
      {
        id: "important",
        name: "-IMPORTANT-",
        channels: [
          { id: "rules", name: "rules", kind: "text", unread: 3 },
          { id: "sigmas", name: "sigmas-wwwww", kind: "announcement" },
          { id: "announce", name: "announcements", kind: "announcement", unread: 101 },
          { id: "invite-rewards", name: "invite-rewards", kind: "announcement" },
          { id: "deployment", name: "deployment", kind: "announcement" },
          { id: "partners", name: "partners", kind: "announcement", unread: 2 },
          { id: "giveaways", name: "giveaways", kind: "announcement", unread: 1 },
          { id: "hall-of-fame", name: "hall-of-fame", kind: "announcement", unread: 1 },
          {
            id: "port-forwarding",
            name: "port-forwarding-tutorial",
            kind: "announcement",
            unread: 6,
          },
          { id: "clowns", name: "clowns", kind: "announcement", unread: 3 },
          { id: "activity-checks", name: "activity-checks", kind: "announcement", unread: 3 },
          { id: "welcome2", name: "welcome", kind: "text", unread: 1 },
          { id: "deployments", name: "deployments", kind: "text", unread: 1 },
        ],
      },
      {
        id: "chatting",
        name: "-chatting-",
        channels: [
          { id: "featured", name: "featured", kind: "announcement" },
          { id: "general", name: "general", kind: "text" },
          { id: "general-china", name: "general-china", kind: "text" },
          { id: "general-india", name: "general-india", kind: "text" },
          { id: "general-vietnam", name: "general-vietnam", kind: "text", unread: 1 },
        ],
      },
    ],
    messages: {
      general: [
        {
          id: "t1",
          authorId: "hx",
          time: "7/18/26, 8:55 PM",
          dayDivider: "July 18, 2026",
          image:
            "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1200&q=70",
        },
        {
          id: "t2",
          authorId: "whunder",
          time: "7/23/26, 6:47 PM",
          dayDivider: "July 23, 2026",
          content: "im surprised this still exists\nholy dead server\ni joined like 2 years ago",
        },
        {
          id: "t3",
          authorId: "hx",
          time: "7/27/26, 1:24 PM",
          dayDivider: "July 27, 2026",
          content: "why i can't deploy a vps",
          reactions: [{ emoji: "😍", count: 1 }],
        },
      ],
      rules: [
        {
          id: "r1",
          authorId: "whunder",
          time: "1/2/26, 9:00 AM",
          dayDivider: "January 2, 2026",
          content: "1. Be nice\n2. No spam\n3. No self promo without permission",
        },
      ],
    },
    memberGroups: [
      { name: "Online", userIds: ["whunder", "presto", "seven", "ali"] },
      { name: "Offline", userIds: ["hx", "vanguard", "deleted"] },
    ],
  },
  {
    id: "hundredx",
    name: "100xSchool Bootcamp",
    icon: av("100x-school"),
    short: "100x",
    color: "#f0b232",
    badge: 4,
    boostGoal: { current: 0, target: 36 },
    groups: [
      {
        id: "verification",
        name: "Verification",
        channels: [
          { id: "how-to-verify", name: "how-to-verify", kind: "text" },
          { id: "verify", name: "verify", kind: "text" },
          { id: "help", name: "help", kind: "forum", isNew: true, unread: 22 },
        ],
      },
      {
        id: "info",
        name: "Information",
        channels: [
          { id: "rules", name: "rules", kind: "text" },
          { id: "announcements-hx", name: "announcements", kind: "announcement" },
        ],
      },
      {
        id: "cohort",
        name: "Cohort 3",
        channels: [
          { id: "lectures", name: "lectures", kind: "announcement" },
          { id: "doubts", name: "doubts", kind: "text", unread: 4 },
          { id: "projects", name: "projects", kind: "text" },
          { id: "lounge", name: "Lounge", kind: "voice" },
        ],
      },
    ],
    messages: {
      verify: [
        {
          id: "v0",
          authorId: "aditi",
          time: "Yesterday at 11:37 AM",
          dayDivider: "August 4, 2026",
          content: "/verify",
        },
        {
          id: "v1",
          authorId: "carl",
          time: "Yesterday at 11:37 AM",
          content:
            "**Discord Verification (Required)** 🔒\n\nWelcome to 100xSchool Bootcamp! Please verify to unlock the rest of the server.\n\n**Important Note** ⚠️\n1. Use the `/verify` command in this channel\n2. Complete the captcha prompt from Carl-bot\n3. Accept the server rules when prompted\n\n• Do not share verification codes\n• One account per student\n• Need help? Open a post in #help\n\n**Need Help?** 🆘\nPing @Mod or visit https://100x.dev/verify\n\nReady? Hit verify and let's go 🚀",
          embed: {
            title: "Discord Verification (Required)",
            url: "https://100x.dev/verify",
            description:
              "Complete verification with Carl-bot to access cohort channels, lectures, and project help.",
          },
        },
      ],
      doubts: [
        {
          id: "h1",
          authorId: "anish",
          time: "8/1/26, 11:20 AM",
          dayDivider: "August 1, 2026",
          content: "how do server functions differ from api routes?",
        },
        {
          id: "h2",
          authorId: "dev",
          time: "8/1/26, 11:26 AM",
          content: "typed RPC vs raw HTTP endpoints, basically",
        },
      ],
      rules: [
        {
          id: "hx-r1",
          authorId: "carl",
          time: "1/5/26, 9:00 AM",
          dayDivider: "January 5, 2026",
          content: "1. Be respectful\n2. No spoilers without tags\n3. Keep homework help in #doubts",
        },
      ],
    },
    memberGroups: [
      { name: "Online — 3", userIds: ["dev", "anish", "aditi"] },
      { name: "Offline — 2", userIds: ["hx", "deleted"] },
    ],
  },
  {
    id: "moonlight",
    name: "Moonlight",
    icon: av("moonlight"),
    short: "Ml",
    color: "#3ba55d",
    badge: 3,
    groups: [
      {
        id: "main",
        name: "Main",
        channels: [
          { id: "chat", name: "chat", kind: "text", unread: 3 },
          { id: "clips", name: "clips", kind: "text" },
        ],
      },
    ],
    messages: {
      chat: [
        {
          id: "mo1",
          authorId: "lemon",
          time: "7/30/26, 10:02 PM",
          dayDivider: "July 30, 2026",
          content: "queue up?",
        },
        { id: "mo2", authorId: "venki", time: "7/30/26, 10:03 PM", content: "omw" },
      ],
    },
    memberGroups: [{ name: "Online", userIds: ["lemon", "venki", "steph"] }],
  },
  {
    id: "ms",
    name: "Ms Server",
    icon: "",
    short: "Ms",
    color: "#4e5058",
    groups: [
      {
        id: "main",
        name: "Text Channels",
        channels: [{ id: "general", name: "general", kind: "text" }],
      },
    ],
    messages: {
      general: [
        {
          id: "ms1",
          authorId: "andrew",
          time: "6/15/26, 3:00 PM",
          dayDivider: "June 15, 2026",
          content: "hello world",
        },
      ],
    },
    memberGroups: [{ name: "Online", userIds: ["andrew"] }],
  },
];

export const getUser = (id: string): User => users[id] ?? users["me"]!;
