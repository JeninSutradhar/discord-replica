import { redirect } from "next/navigation";
import { UserSettingsPanel } from "@/components/discord/settings/UserSettingsPanel";
import { requireOwnProfile } from "@/features/users/queries";
import { toProfileDto, toUserSettingsDto } from "@/features/users/serialize";
import { createClient } from "@/lib/supabase/server";

type Props = { params: Promise<{ section: string }> };

export default async function UserSettingsPage({ params }: Props) {
  const { section } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const result = await requireOwnProfile(supabase, user.id);
  if ("error" in result) {
    redirect("/login?error=profile");
  }

  return (
    <UserSettingsPanel
      section={section}
      profile={toProfileDto(result.profile)}
      settings={toUserSettingsDto(result.settings)}
      email={user.email ?? null}
    />
  );
}
