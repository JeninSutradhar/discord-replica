import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, ProfileRow, UserSettingsRow } from "@/types/database";

type Client = SupabaseClient<Database>;

export async function getOwnProfile(supabase: Client, userId: string) {
  return supabase.from("profiles").select("*").eq("id", userId).maybeSingle();
}

export async function getOwnSettings(supabase: Client, userId: string) {
  return supabase.from("user_settings").select("*").eq("user_id", userId).maybeSingle();
}

export async function requireOwnProfile(
  supabase: Client,
  userId: string,
): Promise<{ profile: ProfileRow; settings: UserSettingsRow } | { error: string; status: number }> {
  const [{ data: profile, error: profileError }, { data: settings, error: settingsError }] =
    await Promise.all([getOwnProfile(supabase, userId), getOwnSettings(supabase, userId)]);

  if (profileError) {
    return { error: profileError.message, status: 500 };
  }
  if (settingsError) {
    return { error: settingsError.message, status: 500 };
  }
  if (!profile || !settings) {
    return { error: "Profile not found", status: 404 };
  }

  return { profile, settings };
}
