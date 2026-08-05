import { jsonError, jsonNoContent, jsonOk } from "@/lib/api";
import { requireUser } from "@/features/servers/auth";
import { createClient } from "@/lib/supabase/server";
import type { Json } from "@/types/database";

type Ctx = { params: Promise<{ code: string }> };

type InvitePreview = {
  expired?: boolean;
  code?: string;
  server?: {
    id: string;
    name: string;
    icon_path: string | null;
    approximate_member_count: number;
  };
  channel?: { id: string; name: string | null; type: string } | null;
};

function asPreview(data: Json | null): InvitePreview | null {
  if (data === null) return null;
  if (typeof data !== "object" || Array.isArray(data)) return null;
  return data as InvitePreview;
}

export async function GET(_request: Request, context: Ctx) {
  const { code } = await context.params;
  const supabase = await createClient();

  const { data, error } = await supabase.rpc("get_invite_preview", {
    p_code: decodeURIComponent(code),
  });

  if (error) {
    return jsonError("fetch_failed", error.message, 400);
  }

  const preview = asPreview(data);
  if (!preview) {
    return jsonError("not_found", "Invite not found", 404);
  }
  if (preview.expired) {
    return jsonError("expired", "Invite has expired", 410);
  }

  return jsonOk({
    code: preview.code,
    expired: false,
    server: preview.server
      ? {
          id: preview.server.id,
          name: preview.server.name,
          icon_url: preview.server.icon_path,
          approximate_member_count: preview.server.approximate_member_count,
        }
      : undefined,
    channel: preview.channel ?? null,
  });
}

export async function DELETE(_request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { supabase } = auth;
  const { code } = await context.params;

  const decoded = decodeURIComponent(code);
  const { data: invite, error: fetchError } = await supabase
    .from("invites")
    .select("id")
    .eq("code", decoded)
    .maybeSingle();

  if (fetchError) {
    return jsonError("fetch_failed", fetchError.message, 400);
  }
  if (!invite) {
    return jsonError("not_found", "Invite not found", 404);
  }

  const { error } = await supabase.from("invites").delete().eq("id", invite.id);
  if (error) {
    const status = /permission|policy/i.test(error.message) ? 403 : 400;
    return jsonError(status === 403 ? "forbidden" : "delete_failed", error.message, status);
  }

  return jsonNoContent();
}
