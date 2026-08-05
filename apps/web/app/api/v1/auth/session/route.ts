import { jsonOk } from "@/lib/api";
import { requireOwnProfile } from "@/features/users/queries";
import { toProfileDto } from "@/features/users/serialize";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();

  if (error || !data.user) {
    return jsonOk({ user: null });
  }

  const result = await requireOwnProfile(supabase, data.user.id);
  if ("error" in result) {
    return jsonOk({
      user: {
        id: data.user.id,
        email: data.user.email ?? null,
        profile: null,
      },
    });
  }

  return jsonOk({
    user: {
      id: data.user.id,
      email: data.user.email ?? null,
      profile: toProfileDto(result.profile),
    },
  });
}
