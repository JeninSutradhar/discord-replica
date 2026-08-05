import { jsonError, jsonOk, jsonValidationError } from "@/lib/api";
import { parseJsonBody, requireUser } from "@/features/servers/auth";
import {
  PURPOSE_BUCKET,
  PURPOSE_MAX_BYTES,
  PURPOSE_MIME,
  buildStoragePath,
} from "@/features/uploads/config";
import { signUploadSchema } from "@/lib/validators/uploads";
import { Permission } from "@/lib/permissions/bits";

export async function POST(request: Request) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { user, supabase } = auth;

  const body = await parseJsonBody(request);
  if (body instanceof Response) return body;
  const parsed = signUploadSchema.safeParse(body);
  if (!parsed.success) return jsonValidationError(parsed.error);

  const { purpose, filename, content_type, size_bytes, channel_id, server_id } = parsed.data;

  const allowed = PURPOSE_MIME[purpose];
  if (!allowed.includes(content_type)) {
    return jsonError("unsupported_media", "Content type not allowed for purpose", 415);
  }
  if (size_bytes > PURPOSE_MAX_BYTES[purpose]) {
    return jsonError("payload_too_large", "File exceeds size limit", 413);
  }

  if (purpose === "attachment") {
    if (!channel_id) {
      return jsonError("invalid", "channel_id required for attachments", 400);
    }
    const { data: canSend } = await supabase.rpc("has_perm", {
      p_channel_id: channel_id,
      p_bit: Permission.SEND_MESSAGES,
    });
    if (!canSend) return jsonError("forbidden", "Missing SEND_MESSAGES", 403);
  }

  if (purpose === "server_icon" && server_id) {
    const { data: canManage } = await supabase.rpc("has_server_perm", {
      p_server_id: server_id,
      p_bit: Permission.MANAGE_SERVER,
    });
    if (!canManage) return jsonError("forbidden", "Missing MANAGE_SERVER", 403);
  }

  let path: string;
  try {
    path = buildStoragePath({
      purpose,
      userId: user.id,
      filename,
      channelId: channel_id,
    });
  } catch (e) {
    return jsonError("invalid", e instanceof Error ? e.message : "Invalid path", 400);
  }

  const bucket = PURPOSE_BUCKET[purpose];

  const { data: media, error: insertErr } = await supabase
    .from("media_objects")
    .insert({
      owner_id: user.id,
      bucket,
      path,
      content_type,
      size_bytes,
      purpose,
      status: "pending",
    })
    .select("*")
    .single();

  if (insertErr || !media) {
    return jsonError("create_failed", insertErr?.message ?? "Failed to create media", 400);
  }

  const { data: signed, error: signErr } = await supabase.storage
    .from(bucket)
    .createSignedUploadUrl(path);

  if (signErr || !signed) {
    await supabase.from("media_objects").delete().eq("id", media.id);
    return jsonError("sign_failed", signErr?.message ?? "Failed to sign upload", 400);
  }

  const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();

  return jsonOk({
    media_id: media.id,
    bucket,
    path,
    upload_url: signed.signedUrl,
    token: signed.token,
    expires_at: expiresAt,
  });
}
