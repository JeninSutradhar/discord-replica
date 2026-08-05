import { jsonError, jsonOk, jsonValidationError } from "@/lib/api";
import { toUserSettingsDto } from "@/features/users/serialize";
import { createClient } from "@/lib/supabase/server";
import { putUserSettingsSchema } from "@/lib/validators/profile";
import type { Json, TablesUpdate } from "@/types/database";

export async function PUT(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return jsonError("unauthorized", "Not authenticated", 401);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("invalid_json", "Request body must be JSON", 400);
  }

  const parsed = putUserSettingsSchema.safeParse(body);
  if (!parsed.success) {
    return jsonValidationError(parsed.error);
  }

  const update: TablesUpdate<"user_settings"> = {};
  const payload = parsed.data;

  if (payload.theme !== undefined) update.theme = payload.theme;
  if (payload.message_display !== undefined) update.message_display = payload.message_display;
  if (payload.ui_density !== undefined) update.ui_density = payload.ui_density;
  if (payload.locale !== undefined) update.locale = payload.locale;
  if (payload.timezone !== undefined) update.timezone = payload.timezone;
  if (payload.theme_colors !== undefined) update.theme_colors = payload.theme_colors as Json;
  if (payload.accessibility !== undefined) update.accessibility = payload.accessibility as Json;
  if (payload.appearance !== undefined) update.appearance = payload.appearance as Json;
  if (payload.text_and_images !== undefined) {
    update.text_and_images = payload.text_and_images as Json;
  }
  if (payload.notifications !== undefined) update.notifications = payload.notifications as Json;
  if (payload.keybinds !== undefined) update.keybinds = payload.keybinds as Json;
  if (payload.privacy !== undefined) update.privacy = payload.privacy as Json;
  if (payload.voice_and_video !== undefined) {
    update.voice_and_video = payload.voice_and_video as Json;
  }
  if (payload.streamer_mode !== undefined) update.streamer_mode = payload.streamer_mode as Json;
  if (payload.advanced !== undefined) update.advanced = payload.advanced as Json;

  const { data: row, error } = await supabase
    .from("user_settings")
    .update(update)
    .eq("user_id", user.id)
    .select("*")
    .single();

  if (error || !row) {
    return jsonError("update_failed", error?.message ?? "Update failed", 400);
  }

  return jsonOk(toUserSettingsDto(row));
}
