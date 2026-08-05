import { jsonError, jsonOk, jsonValidationError } from "@/lib/api";
import { createClient } from "@/lib/supabase/server";
import { registerSchema } from "@/lib/validators/auth";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("invalid_json", "Request body must be JSON", 400);
  }

  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return jsonValidationError(parsed.error);
  }

  const { email, password, username, display_name } = parsed.data;
  const supabase = await createClient();

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        username,
        display_name,
      },
    },
  });

  if (error) {
    const message = error.message.toLowerCase();
    if (message.includes("already") || message.includes("registered")) {
      return jsonError("conflict", "Email is already registered", 409);
    }
    if (error.status === 429) {
      return jsonError("rate_limited", error.message, 429);
    }
    return jsonError("auth_error", error.message, 400);
  }

  const userId = data.user?.id;
  if (!userId) {
    return jsonError("auth_error", "Registration failed", 400);
  }

  const emailConfirmationRequired = !data.session;

  return jsonOk(
    {
      user_id: userId,
      session: data.session ? { user_id: userId } : null,
      email_confirmation_required: emailConfirmationRequired,
    },
    201,
  );
}
