import { jsonError, jsonOk, jsonValidationError } from "@/lib/api";
import { parseJsonBody, requireUser } from "@/features/servers/auth";
import { toServerDto } from "@/features/servers/serialize";
import { createServerSchema } from "@/lib/validators/servers";
import type { Json } from "@/types/database";

type CreateServerResult = {
  server_id: string;
  default_channel_id: string;
};

function asCreateResult(data: Json | null): CreateServerResult | null {
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  const obj = data as Record<string, unknown>;
  if (typeof obj.server_id !== "string" || typeof obj.default_channel_id !== "string") {
    return null;
  }
  return {
    server_id: obj.server_id,
    default_channel_id: obj.default_channel_id,
  };
}

export async function GET() {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { user, supabase } = auth;

  const { data: memberships, error: memError } = await supabase
    .from("server_members")
    .select("server_id, joined_at")
    .eq("user_id", user.id);

  if (memError) {
    return jsonError("list_failed", memError.message, 400);
  }

  if (!memberships?.length) {
    return jsonOk([]);
  }

  const ids = memberships.map((m) => m.server_id);
  const joinedById = new Map(memberships.map((m) => [m.server_id, m.joined_at]));

  const { data: servers, error } = await supabase
    .from("servers")
    .select("*")
    .in("id", ids)
    .is("deleted_at", null);

  if (error) {
    return jsonError("list_failed", error.message, 400);
  }

  return jsonOk(
    (servers ?? []).map((s) => toServerDto(s, joinedById.get(s.id))),
  );
}

export async function POST(request: Request) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { supabase } = auth;

  const body = await parseJsonBody(request);
  if (body instanceof Response) return body;

  const parsed = createServerSchema.safeParse(body);
  if (!parsed.success) {
    return jsonValidationError(parsed.error);
  }

  let iconPath: string | null = null;
  if (parsed.data.icon_media_id) {
    const { data: media, error: mediaError } = await supabase
      .from("media_objects")
      .select("id, path, purpose, owner_id, status")
      .eq("id", parsed.data.icon_media_id)
      .maybeSingle();

    if (mediaError || !media || media.owner_id !== auth.user.id) {
      return jsonError("forbidden", "Icon media not owned", 403);
    }
    if (media.purpose !== "server_icon") {
      return jsonError("invalid_media", "Media purpose must be server_icon", 400);
    }
    if (media.status !== "ready") {
      return jsonError("invalid_media", "Media is not ready", 400);
    }
    iconPath = media.path;
  }

  const { data: rpcData, error: rpcError } = await supabase.rpc("create_server", {
    p_name: parsed.data.name,
    p_icon_path: iconPath ?? undefined,
  });

  if (rpcError) {
    return jsonError("create_failed", rpcError.message, 400);
  }

  const created = asCreateResult(rpcData);
  if (!created) {
    return jsonError("create_failed", "Unexpected create_server response", 500);
  }

  const { data: server, error: fetchError } = await supabase
    .from("servers")
    .select("*")
    .eq("id", created.server_id)
    .single();

  if (fetchError || !server) {
    return jsonError("create_failed", fetchError?.message ?? "Server not found after create", 500);
  }

  return jsonOk(
    {
      server: toServerDto(server),
      default_channel_id: created.default_channel_id,
    },
    201,
  );
}
