import { redirect } from "next/navigation";
import { AppShell } from "@/components/discord/AppShell";
import { requireOwnProfile } from "@/features/users/queries";
import { toProfileDto } from "@/features/users/serialize";
import { createClient } from "@/lib/supabase/server";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();

  if (error || !data.user) {
    redirect("/login");
  }

  const result = await requireOwnProfile(supabase, data.user.id);
  if ("error" in result) {
    redirect("/login?error=profile");
  }

  const profile = toProfileDto(result.profile);

  return (
    <AppShell
      user={{
        id: data.user.id,
        email: data.user.email ?? null,
        displayName: profile.display_name,
        username: profile.username,
        status: profile.status,
        customStatus: profile.custom_status,
        avatarUrl: profile.avatar_url,
        bannerUrl: profile.banner_url,
        accentColor: profile.accent_color,
        bio: profile.bio,
        pronouns: profile.pronouns,
      }}
    >
      {children}
    </AppShell>
  );
}
