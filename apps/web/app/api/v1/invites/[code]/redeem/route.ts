import { jsonError, jsonOk } from "@/lib/api";
import { requireUser } from "@/features/servers/auth";
import type { Json } from "@/types/database";

type Ctx = { params: Promise<{ code: string }> };

type RedeemResult = {
  server_id: string;
  channel_id: string | null;
  already_member?: boolean;
};

function asRedeem(data: Json | null): RedeemResult | null {
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  const obj = data as Record<string, unknown>;
  if (typeof obj.server_id !== "string") return null;
  return {
    server_id: obj.server_id,
    channel_id: typeof obj.channel_id === "string" ? obj.channel_id : null,
    already_member: Boolean(obj.already_member),
  };
}

export async function POST(_request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { supabase } = auth;
  const { code } = await context.params;

  const { data, error } = await supabase.rpc("redeem_invite", {
    p_code: decodeURIComponent(code),
  });

  if (error) {
    const msg = error.message.toLowerCase();
    if (msg.includes("not found")) {
      return jsonError("not_found", "Invite not found", 404);
    }
    if (msg.includes("expired") || msg.includes("max uses")) {
      return jsonError("expired", error.message, 410);
    }
    if (msg.includes("banned")) {
      return jsonError("forbidden", "You are banned from this server", 403);
    }
    return jsonError("redeem_failed", error.message, 400);
  }

  const result = asRedeem(data);
  if (!result) {
    return jsonError("redeem_failed", "Unexpected redeem_invite response", 500);
  }

  return jsonOk({
    server_id: result.server_id,
    channel_id: result.channel_id,
    already_member: result.already_member ?? false,
  });
}
