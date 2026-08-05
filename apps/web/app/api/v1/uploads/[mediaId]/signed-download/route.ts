import { jsonError, jsonOk, jsonValidationError } from "@/lib/api";
import { parseJsonBody, requireUser } from "@/features/servers/auth";
import { signedDownloadSchema } from "@/lib/validators/uploads";
import { createAdminClient } from "@/lib/supabase/admin";

type Ctx = { params: Promise<{ mediaId: string }> };

export async function POST(request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { user, supabase } = auth;
  const { mediaId } = await context.params;

  const body = await parseJsonBody(request);
  if (body instanceof Response) return body;
  const parsed = signedDownloadSchema.safeParse(body ?? {});
  if (!parsed.success) return jsonValidationError(parsed.error);

  const { data: media, error } = await supabase
    .from("media_objects")
    .select("*")
    .eq("id", mediaId)
    .maybeSingle();

  if (error || !media) return jsonError("not_found", "Media not found", 404);
  if (media.status !== "ready") return jsonError("not_ready", "Media not ready", 400);

  const isOwner = media.owner_id === user.id;
  if (!isOwner) {
    const { data: att } = await supabase
      .from("message_attachments")
      .select("message_id")
      .eq("media_object_id", mediaId)
      .limit(1)
      .maybeSingle();
    if (!att) return jsonError("forbidden", "No access to media", 403);
    const { data: canView } = await supabase.rpc("can_view_message", {
      p_message_id: att.message_id,
    });
    if (!canView) return jsonError("forbidden", "No access to media", 403);
  }

  const admin = createAdminClient();
  const { data: signed, error: signErr } = await admin.storage
    .from(media.bucket)
    .createSignedUrl(media.path, parsed.data.expires_in);

  if (signErr || !signed) {
    return jsonError("sign_failed", signErr?.message ?? "Failed to sign", 400);
  }

  const expiresAt = new Date(Date.now() + parsed.data.expires_in * 1000).toISOString();
  return jsonOk({ url: signed.signedUrl, expires_at: expiresAt });
}
