import { jsonError, jsonNoContent, jsonOk } from "@/lib/api";
import { parseJsonBody, requireUser } from "@/features/servers/auth";

type Ctx = { params: Promise<{ widgetId: string }> };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Db = { from: (t: string) => any };

export async function PATCH(request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { user, supabase } = auth;
  const db = supabase as unknown as Db;
  const { widgetId } = await context.params;

  const body = await parseJsonBody(request);
  if (body instanceof Response) return body;
  const b = body as {
    type?: string;
    title?: string;
    payload?: Record<string, unknown>;
    position?: number;
  };

  const update: Record<string, unknown> = {};
  if (b.type !== undefined) update.type = b.type;
  if (b.title !== undefined) update.title = b.title;
  if (b.payload !== undefined) update.payload = b.payload;
  if (b.position !== undefined) update.position = b.position;

  if (!Object.keys(update).length) {
    return jsonError("validation_error", "Nothing to update", 400);
  }

  const { data, error } = await db
    .from("profile_widgets")
    .update(update)
    .eq("id", widgetId)
    .eq("user_id", user.id)
    .select("*")
    .maybeSingle();

  if (error) return jsonError("update_failed", error.message, 400);
  if (!data) return jsonError("not_found", "Widget not found", 404);
  return jsonOk(data);
}

export async function DELETE(_request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { user, supabase } = auth;
  const db = supabase as unknown as Db;
  const { widgetId } = await context.params;

  const { error, count } = await db
    .from("profile_widgets")
    .delete({ count: "exact" })
    .eq("id", widgetId)
    .eq("user_id", user.id);

  if (error) return jsonError("delete_failed", error.message, 400);
  if (count === 0) return jsonError("not_found", "Widget not found", 404);
  return jsonNoContent();
}
