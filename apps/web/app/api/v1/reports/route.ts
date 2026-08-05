import { jsonError, jsonOk } from "@/lib/api";
import { parseJsonBody, requireUser } from "@/features/servers/auth";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Db = { from: (t: string) => any };

export async function POST(request: Request) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { user, supabase } = auth;
  const db = supabase as unknown as Db;

  const body = await parseJsonBody(request);
  if (body instanceof Response) return body;
  const b = body as {
    reason?: string;
    server_id?: string;
    channel_id?: string;
    message_id?: string;
    reported_user_id?: string;
  };

  if (!b.reason?.trim()) return jsonError("validation_error", "reason is required", 400);
  if (!b.server_id && !b.channel_id && !b.message_id && !b.reported_user_id) {
    return jsonError("validation_error", "At least one target is required", 400);
  }

  const { data, error } = await db
    .from("content_reports")
    .insert({
      reporter_id: user.id,
      reason: b.reason.trim(),
      server_id: b.server_id ?? null,
      channel_id: b.channel_id ?? null,
      message_id: b.message_id ?? null,
      reported_user_id: b.reported_user_id ?? null,
    })
    .select("*")
    .single();

  if (error || !data) return jsonError("create_failed", error?.message ?? "Failed", 400);
  return jsonOk(data, 201);
}
