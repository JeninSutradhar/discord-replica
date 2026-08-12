export type DiscoverServer = {
  id: string;
  name: string;
  description: string;
  members: string;
  online: string;
  icon: string;
  banner: string;
  tags: string[];
};

const av = (seed: string) =>
  `https://api.dicebear.com/9.x/thumbs/svg?seed=${encodeURIComponent(seed)}&radius=50`;

export const discoverServers: DiscoverServer[] = [
  {
    id: "gaming-hub",
    name: "Gaming Hub",
    description: "Find teammates, share clips, and hang out after ranked.",
    members: "182K",
    online: "12.4K",
    icon: av("gaming-hub"),
    banner: "#5865f2",
    tags: ["Gaming", "LFG"],
  },
  {
    id: "dev-lounge",
    name: "Dev Lounge",
    description: "Web, mobile, and systems engineers sharing resources.",
    members: "94K",
    online: "6.1K",
    icon: av("dev-lounge"),
    banner: "#23a55a",
    tags: ["Programming", "Career"],
  },
  {
    id: "anime-cafe",
    name: "Anime Café",
    description: "Weekly watch parties, theory crafting, and memes.",
    members: "210K",
    online: "18K",
    icon: av("anime-cafe"),
    banner: "#eb459e",
    tags: ["Anime", "Social"],
  },
  {
    id: "music-makers",
    name: "Music Makers",
    description: "Producers, singers, and beat-makers collaborate here.",
    members: "41K",
    online: "2.8K",
    icon: av("music-makers"),
    banner: "#f0b232",
    tags: ["Music", "Creators"],
  },
  {
    id: "study-together",
    name: "Study Together",
    description: "Pomodoro rooms, accountability buddies, exam prep.",
    members: "67K",
    online: "9.2K",
    icon: av("study-together"),
    banner: "#00a8fc",
    tags: ["Education", "Study"],
  },
  {
    id: "art-studio",
    name: "Art Studio",
    description: "Share WIPs, get critique, and join monthly challenges.",
    members: "55K",
    online: "3.4K",
    icon: av("art-studio"),
    banner: "#9b59b6",
    tags: ["Art", "Design"],
  },
];
