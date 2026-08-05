import { jsonError, jsonOk } from "@/lib/api";
import { parseJsonBody, requireUser } from "@/features/servers/auth";

type Ctx = { params: Promise<{ appId: string }> };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Db = { from: (t: string) => any };

export async function PUT(request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { user, supabase } = auth;
  const db = supabase as unknown as Db;
  const { appId } = await context.params;

  const { data: app } = await db
    .from("applications")
    .select("id, owner_id")
    .eq("id", appId)
    .maybeSingle();
  if (!app) return jsonError("not_found", "Application not found", 404);
  if (app.owner_id !== user.id) return jsonError("forbidden", "Not the application owner", 403);

  const body = await parseJsonBody(request);
  if (body instanceof Response) return body;
  const b = body as { commands?: { name: string; description?: string }[] };
  if (!Array.isArray(b.commands)) {
    return jsonError("validation_error", "commands array is required", 400);
  }

  const { error: delErr } = await db.from("application_commands").delete().eq("application_id", appId);
  if (delErr) return jsonError("replace_failed", delErr.message, 400);

  if (b.commands.length === 0) return jsonOk([]);

  const rows = b.commands.map((c) => ({
    application_id: appId,
    name: c.name,
    description: c.description ?? "",
  }));

  const { data, error } = await db.from("application_commands").insert(rows).select("*");
  if (error) return jsonError("replace_failed", error.message, 400);
  return jsonOk(data ?? []);
}
