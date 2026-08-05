import { jsonError, jsonOk, jsonValidationError } from "@/lib/api";
import { toProfileDto } from "@/features/users/serialize";
import { createClient } from "@/lib/supabase/server";
import { patchStatusSchema } from "@/lib/validators/profile";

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

  const parsed = patchStatusSchema.safeParse(body);
  if (!parsed.success) {
    return jsonValidationError(parsed.error);
  }

  const { data, error } = await supabase
    .from("profiles")
    .update(parsed.data)
    .eq("id", user.id)
    .select("*")
    .single();

  if (error || !data) {
    return jsonError("update_failed", error?.message ?? "Update failed", 400);
  }

  return jsonOk(toProfileDto(data));
}
