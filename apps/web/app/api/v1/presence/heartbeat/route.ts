import { jsonError, jsonNoContent, jsonValidationError } from "@/lib/api";
import { parseJsonBody, requireUser } from "@/features/servers/auth";
import { presenceHeartbeatSchema } from "@/lib/validators/dms";
import type { Json } from "@/types/database";

const THROTTLE_MS = 60_000;

export async function POST(request: Request) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { user, supabase } = auth;

  const body = await parseJsonBody(request);
  if (body instanceof Response) return body;
  const parsed = presenceHeartbeatSchema.safeParse(body);
  if (!parsed.success) return jsonValidationError(parsed.error);

  const { data: existing } = await supabase
    .from("presence_snapshots")
    .select("last_seen_at, status, custom_status")
    .eq("user_id", user.id)
    .maybeSingle();

  if (existing?.last_seen_at) {
    const last = new Date(existing.last_seen_at).getTime();
    if (Date.now() - last < THROTTLE_MS) {
      return jsonNoContent();
    }
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("status, custom_status")
    .eq("id", user.id)
    .single();

  const status = parsed.data.status ?? profile?.status ?? "online";
  const custom_status = profile?.custom_status ?? null;

  const { error } = await supabase.from("presence_snapshots").upsert(
    {
      user_id: user.id,
      status,
      custom_status,
      activities: (parsed.data.activities ?? []) as Json,
      client_status: (parsed.data.client_status ?? {}) as Json,
      last_seen_at: new Date().toISOString(),
    },
    { onConflict: "user_id" },
  );

  if (error) return jsonError("heartbeat_failed", error.message, 400);
  return jsonNoContent();
}
