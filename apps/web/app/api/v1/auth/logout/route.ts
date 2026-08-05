import { jsonError, jsonNoContent } from "@/lib/api";
import { createClient } from "@/lib/supabase/server";

export async function POST() {
  const supabase = await createClient();
  const { data, error: userError } = await supabase.auth.getUser();

  if (userError || !data.user) {
    return jsonError("unauthorized", "Not authenticated", 401);
  }

  const { error } = await supabase.auth.signOut();
  if (error) {
    return jsonError("auth_error", error.message, 400);
  }

  return jsonNoContent();
}
