import { jsonError, jsonOk } from "@/lib/api";
import { requireUser } from "@/features/servers/auth";
import { toMediaObjectDto } from "@/features/uploads/serialize";
import { createAdminClient } from "@/lib/supabase/admin";

type Ctx = { params: Promise<{ mediaId: string }> };

export async function POST(_request: Request, context: Ctx) {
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
  if (media.status === "ready") return jsonOk(toMediaObjectDto(media));
  if (media.status === "rejected") {
    return jsonError("rejected", "Media was rejected", 422);
  }

  const admin = createAdminClient();
  const folder = media.path.includes("/")
    ? media.path.slice(0, media.path.lastIndexOf("/"))
    : "";
  const fileName = media.path.includes("/")
    ? media.path.slice(media.path.lastIndexOf("/") + 1)
    : media.path;

  const { data: listed, error: listErr } = await admin.storage
    .from(media.bucket)
    .list(folder || undefined, { search: fileName, limit: 20 });

  if (listErr) {
    return jsonError("verify_failed", listErr.message, 400);
  }

  const obj = (listed ?? []).find((f) => f.name === fileName);
  if (!obj) {
    return jsonError("not_uploaded", "Object not found in storage", 409);
  }

  const actualSize = typeof obj.metadata?.size === "number" ? obj.metadata.size : null;
  if (actualSize != null && actualSize > media.size_bytes * 1.05 + 1024) {
    await supabase
      .from("media_objects")
      .update({ status: "rejected" })
      .eq("id", media.id);
    return jsonError("rejected", "Uploaded size exceeds declared size", 422);
  }

  const { data: updated, error: updErr } = await supabase
    .from("media_objects")
    .update({ status: "ready" })
    .eq("id", media.id)
    .select("*")
    .single();

  if (updErr || !updated) {
    return jsonError("update_failed", updErr?.message ?? "Failed to mark ready", 400);
  }

  return jsonOk(toMediaObjectDto(updated));
}
