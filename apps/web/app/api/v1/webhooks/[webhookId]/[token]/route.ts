import { createHash } from "crypto";
import { jsonError, jsonOk } from "@/lib/api";
import { parseJsonBody } from "@/features/servers/auth";
import { createAdminClient } from "@/lib/supabase/admin";

type Ctx = { params: Promise<{ webhookId: string; token: string }> };

export async function POST(request: Request, context: Ctx) {
  const { webhookId, token } = await context.params;

  const body = await parseJsonBody(request);
  if (body instanceof Response) return body;
  const b = body as { content?: string };
  if (!b.content?.trim()) return jsonError("validation_error", "content is required", 400);

  let admin;
  try {
    admin = createAdminClient();
  } catch {
    return jsonError("misconfigured", "Service role not configured", 503);
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const db = admin as unknown as { from: (t: string) => any };

  const { data: webhook } = await db
    .from("webhooks")
    .select("id, channel_id, token_hash")
    .eq("id", webhookId)
    .maybeSingle();

  if (!webhook) return jsonError("not_found", "Webhook not found", 404);

  const hash = createHash("sha256").update(token).digest("hex");
  if (hash !== webhook.token_hash) {
    return jsonError("unauthorized", "Invalid webhook token", 401);
  }

  const { data, error } = await db
    .from("messages")
    .insert({
      channel_id: webhook.channel_id,
      author_id: null,
      webhook_id: webhook.id,
      content: b.content.trim(),
      type: "default",
    })
    .select("*")
    .single();

  if (error || !data) return jsonError("execute_failed", error?.message ?? "Failed", 400);
  return jsonOk(data, 201);
}
