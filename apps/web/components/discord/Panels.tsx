import { getUser, type Server } from "@/lib/discord-data";
import { useDiscordApp } from "@/lib/discord-app-context";
import { Avatar } from "./primitives";
import { MoreHorizontal, UserRoundPlus } from "lucide-react";

export function MemberList({ server }: { server: Server }) {
  const { openProfile } = useDiscordApp();
  const hasAnyone = server.memberGroups.some((g) => g.userIds.length > 0);

  return (
    <aside className="dc-scroll hidden w-60 shrink-0 overflow-y-auto bg-dc-members pt-4 pb-5 lg:block">
      {!hasAnyone ? (
        <p className="px-4 py-6 text-[13px] text-dc-muted">No members to show.</p>
      ) : (
        server.memberGroups.map((g) => (
          <div key={g.name} className="mb-4">
            <h3 className="mb-1 px-2 text-[12px] leading-4 font-semibold tracking-[0.02em] text-dc-muted uppercase">
              {g.name} — {g.userIds.length}
            </h3>
            <div className="px-2">
              {g.userIds.map((id) => {
                const u = getUser(id);
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => openProfile(id)}
                    className="flex h-[42px] w-full items-center gap-3 rounded-[4px] px-2 text-left transition-colors hover:bg-dc-modifier-hover"
                    style={{ opacity: u.status === "offline" ? 0.3 : 1 }}
                  >
                    <Avatar
                      src={u.avatar}
                      alt={u.name}
                      size={32}
                      status={u.status}
                      ring="var(--dc-members)"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1">
                        <span
                          className="truncate text-[16px] leading-5 font-medium"
                          style={{ color: u.color ?? "#949ba4" }}
                        >
                          {u.name}
                        </span>
                        {u.tag && (
                          <span
                            className="shrink-0 rounded-[3px] px-1 text-[10px] leading-[14px] font-bold text-white uppercase"
                            style={{
                              backgroundColor: u.tag.kind === "bot" ? "#5865f2" : "#3f4147",
                            }}
                          >
                            {u.tag.label}
                          </span>
                        )}
                      </span>
                      {u.activity && (
                        <span className="block truncate text-[12px] leading-4 text-dc-muted">
                          {u.activity}
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ))
      )}
    </aside>
  );
}

export function ProfilePanel({
  userId,
  onViewFull,
}: {
  userId: string;
  onViewFull?: () => void;
}) {
  const u = getUser(userId);
  return (
    <aside className="dc-scroll hidden w-[340px] shrink-0 overflow-y-auto bg-dc-members p-4 xl:block">
      <div className="overflow-hidden rounded-[8px] bg-[#232428]">
        <div className="relative h-[100px]" style={{ backgroundColor: u.banner ?? "#5865f2" }}>
          <div className="absolute top-3 right-3 flex gap-2">
            <button
              type="button"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-black/30 text-white"
            >
              <UserRoundPlus className="h-5 w-5" strokeWidth={1.9} />
            </button>
            <button
              type="button"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-black/30 text-white"
            >
              <MoreHorizontal className="h-5 w-5" strokeWidth={1.9} />
            </button>
          </div>
        </div>
        <div className="px-4 pb-4">
          <div className="mb-3 -mt-[46px] w-fit rounded-full border-[6px] border-[#232428]">
            <Avatar src={u.avatar} alt={u.name} size={80} status={u.status} ring="#232428" />
          </div>
          <h2 className="text-[20px] leading-6 font-bold text-dc-header">{u.name}</h2>
          {u.tag?.label ? (
            <p className="mt-1 text-[14px] leading-[18px] text-dc-muted">@{u.tag.label}</p>
          ) : null}
          {u.bio ? (
            <>
              <div className="mt-4 h-px bg-dc-divider" />
              <h4 className="mt-3 text-[12px] leading-4 font-bold text-dc-header uppercase">
                About Me
              </h4>
              <p className="mt-1 text-[14px] leading-[18px] text-dc-normal">{u.bio}</p>
            </>
          ) : null}
          {u.memberSince ? (
            <>
              <h4 className="mt-4 text-[12px] leading-4 font-bold text-dc-header uppercase">
                Member Since
              </h4>
              <p className="mt-1 text-[14px] leading-[18px] text-dc-normal">{u.memberSince}</p>
            </>
          ) : null}
        </div>
      </div>
      <button
        type="button"
        onClick={onViewFull}
        className="mt-4 h-9 w-full rounded-[3px] bg-dc-blurple text-[14px] leading-4 font-medium text-white transition-colors hover:bg-dc-blurple-hover"
      >
        View Full Profile
      </button>
    </aside>
  );
}
