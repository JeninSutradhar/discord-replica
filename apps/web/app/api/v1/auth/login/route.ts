import { jsonError, jsonOk, jsonValidationError } from "@/lib/api";
import { createClient } from "@/lib/supabase/server";
import { loginSchema } from "@/lib/validators/auth";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("invalid_json", "Request body must be JSON", 400);
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return jsonValidationError(parsed.error);
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);

  if (error) {
    if (error.status === 429) {
      return jsonError("rate_limited", error.message, 429);
    }
    return jsonError("invalid_credentials", "Invalid email or password", 401);
  }

  if (!data.user) {
    return jsonError("invalid_credentials", "Invalid email or password", 401);
  }

  return jsonOk({ user_id: data.user.id });
}
