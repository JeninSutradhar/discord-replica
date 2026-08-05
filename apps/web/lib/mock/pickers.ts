export const emojiCategories = [
  {
    name: "Smileys",
    emojis: ["😀", "😁", "😂", "🤣", "😊", "😍", "🤩", "😎", "🤔", "😴", "😭", "😤", "🤯", "🥳", "😈", "👻"],
  },
  {
    name: "Gestures",
    emojis: ["👍", "👎", "👏", "🙌", "🤝", "✌️", "🤞", "🤙", "💪", "🫡", "🫶", "❤️", "🔥", "✨", "💯", "🎉"],
  },
  {
    name: "Objects",
    emojis: ["🎮", "🎧", "💻", "📱", "⌨️", "🖥️", "📷", "🎵", "📚", "☕", "🍕", "🚀", "⚡", "💎", "🏆", "🎁"],
  },
];

export const gifLibrary = [
  {
    id: "g1",
    label: "Hello",
    url: "https://media.giphy.com/media/3o7aCTPPm4OHfRLSH6/giphy.gif",
  },
  {
    id: "g2",
    label: "Party",
    url: "https://media.giphy.com/media/l0MYt5jPR6QX5pnqM/giphy.gif",
  },
  {
    id: "g3",
    label: "Agree",
    url: "https://media.giphy.com/media/111ebonMs90YLu/giphy.gif",
  },
  {
    id: "g4",
    label: "Thinking",
    url: "https://media.giphy.com/media/3o7bu3XilJ5BOiSZtg/giphy.gif",
  },
  {
    id: "g5",
    label: "Wow",
    url: "https://media.giphy.com/media/l0MYC0LajbaPoEADu/giphy.gif",
  },
  {
    id: "g6",
    label: "Cry",
    url: "https://media.giphy.com/media/ROF8OQvDgtQla/giphy.gif",
  },
];

export const stickerLibrary = [
  { id: "s1", label: "Wumpus Wave", emoji: "👋" },
  { id: "s2", label: "Wumpus Love", emoji: "💖" },
  { id: "s3", label: "Wumpus Angry", emoji: "💢" },
  { id: "s4", label: "Wumpus Sleep", emoji: "💤" },
  { id: "s5", label: "Clyde Happy", emoji: "😊" },
  { id: "s6", label: "Clyde Cool", emoji: "😎" },
];

/** Empty until profile widgets are backed by API. Kept for type compatibility. */
export const profileWidgets: { id: string; title: string; image: string }[] = [];

