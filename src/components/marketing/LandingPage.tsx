import { Link } from "@tanstack/react-router";
import { setSession } from "@/lib/session";

const DiscordLogo = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 124 34" className={className} fill="currentColor">
    <path d="M26.0015 6.9529C24.0021 6.0384 21.8787 5.37198 19.6623 5C19.3834 5.50082 19.0736 6.1847 18.8686 6.72193C16.4561 6.36073 14.0693 6.36073 11.6678 6.72193C11.4479 6.1847 11.1631 5.50082 10.8697 5C8.63842 5.37198 6.51508 6.0384 4.51003 6.9529C0.649561 12.7347 -0.388861 18.3684 0.1215 23.9267C2.79972 25.9227 5.37805 27.1354 7.91835 27.9258C8.47643 27.1753 8.97272 26.3793 9.40726 25.5437C8.50256 25.2074 7.63887 24.7909 6.8155 24.3012C7.02988 24.1436 7.23966 23.9789 7.43911 23.8071C12.2699 26.0732 17.6716 26.0732 22.4707 23.8071C22.675 23.9789 22.879 24.1436 23.0934 24.3012C22.2701 24.7909 21.4063 25.2074 20.5017 25.5437C20.941 26.3793 21.4325 27.1753 21.9906 27.9258C24.5357 27.1354 27.119 25.9227 29.7875 23.9267C30.4455 17.3096 28.6913 11.7289 26.0015 6.9529ZM10.2526 20.8403C8.73371 20.8403 7.49353 19.4604 7.49353 17.7713C7.49353 16.0821 8.70872 14.7023 10.2526 14.7023C11.7817 14.7023 13.0315 16.0821 13.0069 17.7713C13.0069 19.4604 11.7817 20.8403 10.2526 20.8403ZM19.6611 20.8403C18.1423 20.8403 16.9021 19.4604 16.9021 17.7713C16.9021 16.0821 18.1173 14.7023 19.6611 14.7023C21.1902 14.7023 22.44 16.0821 22.4154 17.7713C22.4154 19.4604 21.1902 20.8403 19.6611 20.8403Z" />
    <text x="36" y="24" fontSize="22" fontWeight="700" fontFamily="gg sans, Noto Sans, sans-serif">
      Discord
    </text>
  </svg>
);

export function LandingPage() {
  return (
    <div className="h-screen overflow-y-auto bg-[#5865f2] text-white">
      <a
        href="http://localhost:3001/login"
        className="relative z-20 flex items-center justify-center gap-2 bg-amber-500 px-3 py-2.5 text-center text-[14px] font-semibold text-black hover:bg-amber-400"
      >
        This is the mock UI prototype. For live chat with Supabase, use localhost:3001 →
      </a>
      <div className="relative min-h-screen overflow-hidden bg-gradient-to-br from-[#404eed] via-[#5865f2] to-[#6a35d1]">
        <div className="pointer-events-none absolute inset-0 opacity-30">
          <div className="absolute top-20 left-[10%] h-32 w-32 rounded-full bg-[#eb459e] blur-3xl" />
          <div className="absolute right-[15%] bottom-32 h-40 w-40 rounded-full bg-[#23a55a] blur-3xl" />
          <div className="absolute top-1/3 right-1/4 text-4xl">✦</div>
          <div className="absolute bottom-1/4 left-1/3 text-2xl">✦</div>
        </div>

        <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
          <DiscordLogo className="h-8 w-auto text-white" />
          <nav className="hidden items-center gap-6 text-[16px] font-medium lg:flex">
            {["Download", "Nitro", "Discover", "Safety", "Quests", "Support", "Blog", "Developers", "Careers"].map(
              (l) => (
                <span key={l} className="cursor-default hover:underline">
                  {l}
                </span>
              ),
            )}
          </nav>
          <Link
            to="/login"
            className="rounded-full bg-white px-4 py-2 text-[14px] font-medium text-[#23272a] hover:shadow-lg"
          >
            Log In
          </Link>
        </header>

        <main className="relative z-10 mx-auto grid max-w-6xl items-center gap-10 px-6 pt-16 pb-24 lg:grid-cols-2">
          <div>
            <h1 className="text-[48px] leading-[1.05] font-extrabold tracking-tight uppercase sm:text-[56px]">
              Group chat that&apos;s all fun &amp; games
            </h1>
            <p className="mt-6 max-w-md text-[18px] leading-7 text-white/95">
              Discord is great for playing games and chilling with friends, or even building a
              worldwide community. Customize your own space to talk, play, and hang out.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <button
                type="button"
                className="flex h-14 items-center gap-3 rounded-full bg-white px-8 text-[18px] font-medium text-[#23272a]"
              >
                ↓ Download for Mac
              </button>
              <Link
                to="/channels/$serverId"
                params={{ serverId: "@me" }}
                onClick={() => setSession()}
                className="flex h-14 items-center rounded-full bg-[#23272a] px-8 text-[18px] font-medium text-white hover:bg-black"
              >
                Open Discord in your browser
              </Link>
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-lg">
            <div className="aspect-[4/3] overflow-hidden rounded-[16px] border-8 border-[#1e1f22] bg-[#313338] shadow-2xl">
              <div className="flex h-full">
                <div className="flex w-12 flex-col items-center gap-2 bg-[#1e1f22] py-3">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="h-9 w-9 rounded-full bg-[#5865f2]/80" />
                  ))}
                </div>
                <div className="w-36 bg-[#2b2d31] p-3 text-[12px]">
                  <p className="font-bold"># general</p>
                  <p className="mt-2 text-dc-muted"># gaming</p>
                  <p className="text-dc-muted"># music</p>
                </div>
                <div className="flex-1 space-y-3 p-4 text-[13px]">
                  <p>
                    <span className="font-bold text-pink-300">Alex</span> hey everyone!
                  </p>
                  <p>
                    <span className="font-bold text-green-300">Sam</span> who&apos;s up for a game?
                  </p>
                  <p>
                    <span className="font-bold text-yellow-300">Jordan</span> count me in 🎮
                  </p>
                </div>
              </div>
            </div>
            <div className="absolute -right-4 -bottom-6 w-40 overflow-hidden rounded-[24px] border-4 border-[#1e1f22] bg-[#2b2d31] shadow-xl">
              <div className="grid grid-cols-2 gap-1 p-2">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="aspect-square rounded-lg bg-[#5865f2]/60" />
                ))}
              </div>
              <div className="flex justify-center gap-2 pb-2">
                <div className="h-6 w-6 rounded-full bg-[#f23f43]" />
                <div className="h-6 w-6 rounded-full bg-[#4e5058]" />
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
