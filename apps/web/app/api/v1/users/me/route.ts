import { jsonError, jsonOk, jsonValidationError } from "@/lib/api";
import { requireOwnProfile } from "@/features/users/queries";
import { toProfileDto, toUserSettingsDto } from "@/features/users/serialize";
import { createClient } from "@/lib/supabase/server";
import { patchProfileSchema } from "@/lib/validators/profile";
import type { TablesUpdate } from "@/types/database";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return jsonError("unauthorized", "Not authenticated", 401);
  }

  const result = await requireOwnProfile(supabase, user.id);
  if ("error" in result) {
    return jsonError("not_found", result.error, result.status);
  }

  return jsonOk({
    profile: toProfileDto(result.profile),
    settings: toUserSettingsDto(result.settings),
  });
}

export async function PATCH(request: Request) {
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

  const parsed = patchProfileSchema.safeParse(body);
  if (!parsed.success) {
    return jsonValidationError(parsed.error);
  }

  const { avatar_media_id, banner_media_id, username, ...fields } = parsed.data;
  const update: TablesUpdate<"profiles"> = { ...fields };

  if (username !== undefined) {
    const next = username.toLowerCase();
    const { data: taken } = await supabase
      .from("profiles")
      .select("id")
      .eq("username", next)
      .neq("id", user.id)
      .maybeSingle();
    if (taken) {
      return jsonError("username_taken", "That username is already taken", 409);
    }
    update.username = next;
  }

  if (avatar_media_id !== undefined) {
    if (avatar_media_id === null) {
      update.avatar_path = null;
    } else {
      const { data: media, error } = await supabase
        .from("media_objects")
        .select("id, path, purpose, owner_id, status")
        .eq("id", avatar_media_id)
        .maybeSingle();
      if (error || !media || media.owner_id !== user.id || media.purpose !== "avatar") {
        return jsonError("forbidden", "Avatar media not owned or invalid purpose", 403);
      }
      if (media.status !== "ready") {
        return jsonError("invalid_media", "Media is not ready", 400);
      }
      update.avatar_path = media.path;
    }
  }

  if (banner_media_id !== undefined) {
    if (banner_media_id === null) {
      update.banner_path = null;
    } else {
      const { data: media, error } = await supabase
        .from("media_objects")
        .select("id, path, purpose, owner_id, status")
        .eq("id", banner_media_id)
        .maybeSingle();
      if (error || !media || media.owner_id !== user.id || media.purpose !== "banner") {
        return jsonError("forbidden", "Banner media not owned or invalid purpose", 403);
      }
      if (media.status !== "ready") {
        return jsonError("invalid_media", "Media is not ready", 400);
      }
      update.banner_path = media.path;
    }
  }

  if (Object.keys(update).length === 0) {
    return jsonError("validation_error", "No fields to update", 400);
  }

  const { data, error } = await supabase
    .from("profiles")
    .update(update)
    .eq("id", user.id)
    .select("*")
    .single();

  if (error || !data) {
    return jsonError("update_failed", error?.message ?? "Update failed", 400);
  }

  return jsonOk(toProfileDto(data));
}
