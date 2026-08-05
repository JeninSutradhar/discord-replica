import { jsonError } from "@/lib/api";
import { requireUser } from "@/features/servers/auth";
import { createAdminClient } from "@/lib/supabase/admin";

type Ctx = { params: Promise<{ mediaId: string }> };

export async function DELETE(_request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { user, supabase } = auth;
  const { mediaId } = await context.params;

  const { data: media, error } = await supabase
    .from("media_objects")
    .select("*")
    .eq("id", mediaId)
    .maybeSingle();

  if (error || !media) return jsonError("not_found", "Media not found", 404);
  if (media.owner_id !== user.id) return jsonError("forbidden", "Not media owner", 403);

  const { count } = await supabase
    .from("message_attachments")
    .select("id", { count: "exact", head: true })
    .eq("media_object_id", mediaId);

  if ((count ?? 0) > 0) {
    return jsonError("conflict", "Media is still attached to a message", 409);
  }

  const admin = createAdminClient();
  await admin.storage.from(media.bucket).remove([media.path]);

  const { error: delErr } = await supabase.from("media_objects").delete().eq("id", mediaId);
  if (delErr) return jsonError("delete_failed", delErr.message, 400);

  return new Response(null, { status: 204 });
}
