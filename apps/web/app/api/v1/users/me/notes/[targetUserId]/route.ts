import { jsonError, jsonOk, jsonValidationError } from "@/lib/api";
import { parseJsonBody, requireUser } from "@/features/servers/auth";
import { noteSchema } from "@/lib/validators/friends";

type Ctx = { params: Promise<{ targetUserId: string }> };

export async function GET(_request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { user, supabase } = auth;
  const { targetUserId } = await context.params;

  const { data } = await supabase
    .from("user_notes")
    .select("note")
    .eq("author_id", user.id)
    .eq("target_id", targetUserId)
    .maybeSingle();

  return jsonOk({ note: data?.note ?? "" });
}

export async function PUT(request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { user, supabase } = auth;
  const { targetUserId } = await context.params;

  const body = await parseJsonBody(request);
  if (body instanceof Response) return body;
  const parsed = noteSchema.safeParse(body);
  if (!parsed.success) return jsonValidationError(parsed.error);

  const { data: target } = await supabase
    .from("profiles")
    .select("id")
    .eq("id", targetUserId)
    .maybeSingle();
  if (!target) return jsonError("not_found", "User not found", 404);

  const { data, error } = await supabase
    .from("user_notes")
    .upsert(
      {
        author_id: user.id,
        target_id: targetUserId,
        note: parsed.data.note,
      },
      { onConflict: "author_id,target_id" },
    )
    .select("note")
    .single();

  if (error) return jsonError("save_failed", error.message, 400);
  return jsonOk({ note: data.note });
}
