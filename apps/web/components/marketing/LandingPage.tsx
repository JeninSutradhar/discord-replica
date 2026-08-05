import Link from "next/link";

const HERO_VIDEO =
  "https://cdn.prod.website-files.com/6257adef93867e50d84d30e2%2F6763b611120b46189e164b4a_Discord_Website_Refresh_EN-transcode.mp4";
const EMOJI_VIDEO =
  "https://cdn.prod.website-files.com/6257adef93867e50d84d30e2%2F6787b62a9742f59453ba8919_Discord_Websote_Refresh_Emojis2_EN-transcode.mp4";

function ClydeIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 20" className={className} fill="currentColor" aria-hidden>
      <path d="M23.0212 1.67671C21.3107 0.879656 19.5079 0.318965 17.6584 0C17.4062 0.461838 17.1749 0.934918 16.9708 1.4184C15.003 1.12145 12.9974 1.12145 11.0283 1.4184C10.819 0.934918 10.5936 0.461838 10.3369 0C8.48454 0.318965 6.68105 0.882696 4.96961 1.68537C1.56784 6.77135 0.649832 11.7313 1.11244 16.615C3.10102 18.1207 5.32363 19.2691 7.68979 20C8.22255 19.2751 8.69335 18.5087 9.09693 17.7113C8.34122 17.4258 7.6116 17.0722 6.91695 16.6557C7.10093 16.5209 7.28001 16.3838 7.4534 16.2467C11.5286 18.1994 16.2612 18.1994 20.3382 16.2467C20.5152 16.3948 20.6934 16.5319 20.8737 16.6557C20.1782 17.0729 19.4468 17.4278 18.6902 17.7145C19.0938 18.5085 19.5641 19.2752 20.0951 20C22.4643 19.2721 24.6889 18.1247 26.6778 16.6194C27.2203 10.9591 25.7612 6.04572 23.0212 1.67671ZM9.6817 13.6116C8.39942 13.6116 7.34065 12.4144 7.34065 10.9434C7.34065 9.47237 8.36248 8.26476 9.67765 8.26476C10.9928 8.26476 12.0446 9.47237 12.0223 10.9434C11.9999 12.4144 10.9887 13.6116 9.6817 13.6116ZM18.3199 13.6116C17.0361 13.6116 15.9807 12.4144 15.9807 10.9434C15.9807 9.47237 17.0025 8.26476 18.3199 8.26476C19.6372 8.26476 20.6807 9.47237 20.6584 10.9434C20.636 12.4144 19.6269 13.6116 18.3199 13.6116Z" />
    </svg>
  );
}

function DiscordWordmark({ className }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className ?? ""}`}>
      <ClydeIcon className="h-5 w-7" />
      <span
        className="text-[18px] font-extrabold tracking-tight"
        style={{ fontFamily: "var(--font-display)" }}
      >
        Discord
      </span>
    </span>
  );
}

const NAV = [
  "Download",
  "Nitro",
  "Discover",
  "Safety",
  "Quests",
  "Support",
  "Blog",
  "Developers",
  "Careers",
];

const MARQUEE = ["TALK", "PLAY", "CHAT", "HANG OUT"];

function Stars() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {Array.from({ length: 28 }).map((_, i) => (
        <span
          key={i}
          className="absolute text-[10px] text-white/25"
          style={{
            left: `${(i * 37) % 100}%`,
            top: `${(i * 53) % 100}%`,
            transform: `rotate(${(i * 17) % 360}deg) scale(${0.6 + (i % 3) * 0.35})`,
          }}
        >
          ✦
        </span>
      ))}
    </div>
  );
}

function Marquee() {
  const half = MARQUEE.flatMap((word) => [word, "logo" as const]);
  return (
    <div className="relative z-10 overflow-hidden border-y border-white/10 bg-[#0c0e3a]/80 py-5 backdrop-blur-sm">
      <div className="dc-marquee flex w-max items-center gap-10 whitespace-nowrap">
        {[0, 1].map((copy) => (
          <span key={copy} className="flex items-center gap-10 pr-10">
            {half.map((item, i) =>
              item === "logo" ? (
                <ClydeIcon
                  key={`${copy}-logo-${i}`}
                  className="h-6 w-8 shrink-0 text-white/90 sm:h-8 sm:w-11"
                />
              ) : (
                <span
                  key={`${copy}-${item}-${i}`}
                  className="text-[28px] font-black tracking-[0.08em] text-white uppercase sm:text-[40px]"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  {item}
                </span>
              ),
            )}
          </span>
        ))}
      </div>
    </div>
  );
}

function FriendsMock() {
  const online = [
    { name: "Wumpus", status: "Playing Fortnite", color: "#5865f2", hot: true },
    { name: "Nelly", status: "Listening to Spotify", color: "#eb459e" },
    { name: "Clyde", status: "Online", color: "#23a55a" },
    { name: "Phibi", status: "Idle", color: "#f0b232" },
  ];
  return (
    <div className="relative mx-auto w-full max-w-[420px]">
      <div className="absolute -inset-8 rounded-full bg-[#ff4d9e]/35 blur-3xl" aria-hidden />
      <div className="relative overflow-hidden rounded-[24px] bg-[#1e1f22] p-4 shadow-2xl ring-1 ring-white/10">
        <p className="mb-2 flex items-center gap-1 text-[12px] font-bold tracking-wide text-[#949ba4] uppercase">
          Online — {online.length}
          <span className="text-[10px]">▾</span>
        </p>
        <ul className="space-y-1">
          {online.map((u) => (
            <li
              key={u.name}
              className={`relative flex items-center gap-3 rounded-[12px] px-2 py-2 ${
                u.hot ? "bg-[#2b2d31]" : "hover:bg-[#2b2d31]/60"
              }`}
            >
              <span
                className="relative h-9 w-9 shrink-0 rounded-full"
                style={{ backgroundColor: u.color }}
              >
                <span className="absolute right-0 bottom-0 h-3 w-3 rounded-full border-2 border-[#1e1f22] bg-[#23a55a]" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[15px] font-semibold text-[#f2f3f5]">
                  {u.name}
                </span>
                <span className="block truncate text-[12px] text-[#949ba4]">{u.status}</span>
              </span>
            </li>
          ))}
        </ul>
        {online[0]?.hot ? (
          <div className="absolute top-16 -right-2 z-10 hidden w-[200px] overflow-hidden rounded-[12px] bg-[#111214] shadow-xl ring-1 ring-white/10 sm:block">
            <div className="flex items-center gap-2 bg-[#2b2d31] px-3 py-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-md bg-[#5865f2] text-[10px] font-bold">
                FN
              </span>
              <div>
                <p className="text-[10px] font-bold tracking-wide text-[#949ba4] uppercase">
                  Playing a Game
                </p>
                <p className="text-[13px] font-semibold text-white">Fortnite</p>
              </div>
            </div>
            <div className="px-3 py-2 text-[12px] text-[#dbdee1]">
              Battle Royale — 41 Remaining
            </div>
            <button
              type="button"
              className="m-2 flex h-9 w-[calc(100%-16px)] items-center justify-center rounded-[8px] bg-[#5865f2] text-[13px] font-semibold text-white"
            >
              Ask to Join
            </button>
          </div>
        ) : null}
        <p className="mt-3 text-[12px] font-bold tracking-wide text-[#949ba4] uppercase">
          Offline — 3
        </p>
      </div>
    </div>
  );
}

export function LandingPage() {
  return (
    <div className="min-h-screen overflow-x-hidden bg-[#05071a] text-white">
      {/* —— Hero —— */}
      <section className="relative overflow-hidden bg-[radial-gradient(ellipse_at_top,_#3b3fc4_0%,_#1a1b6b_45%,_#0b0d3a_100%)]">
        <Stars />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_70%_40%,rgba(88,101,242,0.35),transparent_55%)]" />

        <header className="relative z-20 mx-auto flex max-w-[1200px] items-center justify-between gap-4 px-5 py-5 md:px-8">
          <Link href="/" className="shrink-0 text-white" aria-label="Discord home">
            <DiscordWordmark />
          </Link>
          <nav className="hidden items-center gap-5 text-[14px] font-medium xl:flex">
            {NAV.map((item) => (
              <span
                key={item}
                className="cursor-default text-white/95 transition hover:underline"
              >
                {item}
              </span>
            ))}
          </nav>
          <Link
            href="/login"
            className="shrink-0 rounded-full bg-white px-4 py-2.5 text-[14px] font-medium text-[#16181d] shadow-sm transition hover:shadow-md hover:text-[#5865f2]"
          >
            Open Discord
          </Link>
        </header>

        <div className="relative z-10 mx-auto grid max-w-[1200px] items-center gap-8 px-5 pt-8 pb-10 md:px-8 lg:grid-cols-[1fr_1.15fr] lg:gap-6 lg:pt-12 lg:pb-6">
          <div className="max-w-xl">
            <h1
              className="text-[42px] leading-[0.95] font-black tracking-[-0.02em] text-white uppercase sm:text-[56px] lg:text-[64px]"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Group chat that&apos;s all fun &amp; games
            </h1>
            <p className="mt-6 max-w-md text-[16px] leading-7 text-white/90 sm:text-[18px]">
              Discord is great for playing games and chilling with friends, or even building a
              worldwide community. Customize your own space to talk, play, and hang out.
            </p>
          </div>

          <div className="relative mx-auto w-full max-w-[640px] lg:max-w-none">
            <div className="overflow-hidden rounded-[20px] shadow-[0_30px_80px_rgba(0,0,0,0.45)] ring-1 ring-white/10">
              <video
                className="aspect-[16/10] h-auto w-full object-cover"
                autoPlay
                muted
                loop
                playsInline
                preload="metadata"
              >
                <source src={HERO_VIDEO} type="video/mp4" />
              </video>
            </div>
          </div>
        </div>

        <div className="relative z-10 mx-auto flex max-w-[1200px] flex-wrap items-center justify-center gap-4 px-5 pb-16 md:px-8 lg:justify-start lg:pb-20">
          <a
            href="https://discord.com/download"
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-14 items-center gap-3 rounded-full bg-white px-8 text-[18px] font-medium text-[#16181d] transition hover:text-[#5865f2] hover:shadow-lg"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden>
              <path d="M12 3a1 1 0 0 1 1 1v9.586l2.293-2.293a1 1 0 1 1 1.414 1.414l-4 4a1 1 0 0 1-1.414 0l-4-4a1 1 0 1 1 1.414-1.414L11 13.586V4a1 1 0 0 1 1-1Z" />
              <path d="M5 18a1 1 0 0 1 1 1v1h12v-1a1 1 0 1 1 2 0v2a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-2a1 1 0 0 1 1-1Z" />
            </svg>
            Download for Mac
          </a>
          <Link
            href="/login"
            className="inline-flex h-14 items-center rounded-full bg-[#5865f2] px-8 text-[18px] font-medium text-white transition hover:bg-[#4752c4]"
          >
            Open Discord in your browser
          </Link>
        </div>
      </section>

      <Marquee />

      {/* —— Make chats more fun —— */}
      <section className="relative overflow-hidden bg-[linear-gradient(180deg,#0c0e3a_0%,#15175a_50%,#1a1460_100%)] px-5 py-16 md:px-8 md:py-24">
        <Stars />
        <div className="relative z-10 mx-auto max-w-[1100px]">
          <div className="relative overflow-hidden rounded-[32px] bg-[linear-gradient(110deg,#3b4dff_0%,#6b3bff_55%,#9b4dff_100%)] p-6 shadow-2xl sm:rounded-[40px] sm:p-10 lg:p-12">
            <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-12">
              <div className="relative order-2 lg:order-1">
                <div className="absolute -inset-6 rounded-[28px] bg-[#ff2d9b]/50 blur-3xl" aria-hidden />
                <div className="relative overflow-hidden rounded-[24px] shadow-xl ring-1 ring-white/20">
                  <video
                    className="aspect-[9/14] max-h-[520px] w-full object-cover sm:aspect-[4/5]"
                    autoPlay
                    muted
                    loop
                    playsInline
                    preload="metadata"
                  >
                    <source src={EMOJI_VIDEO} type="video/mp4" />
                  </video>
                </div>
                <div
                  className="absolute -top-4 -right-2 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#57f287] text-2xl shadow-lg sm:h-16 sm:w-16"
                  aria-hidden
                >
                  🤖
                </div>
              </div>
              <div className="order-1 lg:order-2">
                <h2
                  className="text-[32px] leading-[1] font-black tracking-tight text-white uppercase sm:text-[44px] lg:text-[52px]"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  Make your group chats more fun
                </h2>
                <p className="mt-5 text-[16px] leading-7 text-white/90 sm:text-[18px]">
                  Use custom emoji, stickers, soundboard effects and more to add your personality
                  to your voice, video, or text chat. Set your avatar and a custom status, and
                  write your own profile to show up in chat your way.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* —— See who's around —— */}
      <section className="relative overflow-hidden bg-[linear-gradient(180deg,#1a1460_0%,#221a78_40%,#2a1f8a_100%)] px-5 py-16 md:px-8 md:py-24">
        <Stars />
        <div className="relative z-10 mx-auto max-w-[1100px]">
          <div className="overflow-hidden rounded-[32px] bg-[linear-gradient(135deg,rgba(70,80,220,0.55),rgba(40,50,160,0.65))] p-6 shadow-2xl ring-1 ring-white/10 sm:rounded-[40px] sm:p-10 lg:p-14">
            <div className="grid items-center gap-12 lg:grid-cols-2">
              <div>
                <h2
                  className="text-[32px] leading-[1] font-black tracking-tight text-white uppercase sm:text-[44px] lg:text-[52px]"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  See who&apos;s around to chill
                </h2>
                <p className="mt-5 text-[16px] leading-7 text-white/90 sm:text-[18px]">
                  See who&apos;s around, playing games, or just hanging out. For supported games,
                  you can see what modes or characters your friends are playing and directly join
                  up.
                </p>
              </div>
              <FriendsMock />
            </div>
          </div>
        </div>
      </section>

      {/* —— CTA band —— */}
      <section className="relative bg-[#0b0d3a] px-5 py-20 text-center md:px-8">
        <h2
          className="mx-auto max-w-3xl text-[36px] leading-[1.05] font-black tracking-tight text-white uppercase sm:text-[48px]"
          style={{ fontFamily: "var(--font-display)" }}
        >
          You can&apos;t scroll anymore. Better go talk.
        </h2>
        <Link
          href="/register"
          className="mt-8 inline-flex h-14 items-center rounded-full bg-[#5865f2] px-10 text-[18px] font-medium text-white transition hover:bg-[#4752c4]"
        >
          Get started
        </Link>
      </section>

      {/* —— Footer —— */}
      <footer className="relative overflow-hidden bg-[linear-gradient(180deg,#2a1f8a_0%,#4b2fb5_55%,#5b3bc7_100%)] pt-16 pb-0 text-white">
        <div className="pointer-events-none absolute inset-x-0 top-0 flex h-24 justify-center gap-8 opacity-90" aria-hidden>
          <span className="text-5xl">🦵</span>
          <span className="text-6xl">👾</span>
          <span className="text-5xl">🦵</span>
        </div>

        <div className="relative z-10 mx-auto grid max-w-[1100px] gap-10 px-5 pt-10 pb-12 md:grid-cols-[220px_1fr] md:px-8 lg:gap-16">
          <div>
            <ClydeIcon className="mb-6 h-8 w-11 text-white" />
            <p className="mb-2 text-[12px] font-semibold uppercase tracking-wide">Language</p>
            <div className="mb-6 flex h-10 w-full max-w-[180px] items-center justify-between rounded-lg bg-white/10 px-3 text-[14px]">
              English
              <span className="opacity-70">▾</span>
            </div>
            <p className="mb-2 text-[12px] font-semibold uppercase tracking-wide">Social</p>
            <div className="flex gap-4 text-[18px] opacity-90">
              <span aria-hidden>𝕏</span>
              <span aria-hidden>◎</span>
              <span aria-hidden>f</span>
              <span aria-hidden>▶</span>
              <span aria-hidden>♪</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
            {(
              [
                ["Product", ["Download", "Nitro", "Status", "App Directory", "Gift Cards"]],
                ["Company", ["About", "Jobs", "Brand", "Newsroom"]],
                [
                  "Resources",
                  [
                    "Support",
                    "Safety",
                    "Blog",
                    "Creators",
                    "Community",
                    "Developers",
                    "Quests",
                    "Feedback",
                  ],
                ],
                [
                  "Policies",
                  ["Terms", "Privacy", "Cookie Settings", "Guidelines", "Licenses"],
                ],
              ] as const
            ).map(([title, links]) => (
              <div key={title}>
                <p className="mb-3 text-[16px] font-bold">{title}</p>
                <ul className="space-y-2 text-[14px] text-white/90">
                  {links.map((l) => (
                    <li key={l}>
                      <span className="cursor-default hover:underline">{l}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="relative mx-auto max-w-[1100px] overflow-hidden px-5 md:px-8">
          <p
            className="translate-y-1/3 select-none text-center text-[22vw] leading-none font-black tracking-tight text-white uppercase sm:text-[18vw] md:text-[160px]"
            style={{ fontFamily: "var(--font-display)" }}
            aria-hidden
          >
            Discord
          </p>
        </div>
      </footer>
    </div>
  );
}
