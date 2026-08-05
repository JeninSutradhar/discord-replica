import { createHmac } from "crypto";
import { jsonError, jsonOk } from "@/lib/api";
import { parseJsonBody, requireUser } from "@/features/servers/auth";

function base64url(input: Buffer | string): string {
  const buf = Buffer.isBuffer(input) ? input : Buffer.from(input);
  return buf.toString("base64").replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}

function signLiveKitToken(apiKey: string, apiSecret: string, identity: string, room: string) {
  const header = { alg: "HS256", typ: "JWT" };
  const now = Math.floor(Date.now() / 1000);
  const payload = {
    iss: apiKey,
    sub: identity,
    nbf: now,
    exp: now + 3600,
    jti: `${identity}-${now}`,
    name: identity,
    video: {
      roomJoin: true,
      room,
      canPublish: true,
      canSubscribe: true,
      canPublishData: true,
      canUpdateOwnMetadata: true,
      canPublishSources: ["camera", "microphone", "screen_share", "screen_share_audio"],
    },
  };
  const h = base64url(JSON.stringify(header));
  const p = base64url(JSON.stringify(payload));
  const sig = createHmac("sha256", apiSecret).update(`${h}.${p}`).digest();
  return `${h}.${p}.${base64url(sig)}`;
}

export async function POST(request: Request) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { user, supabase } = auth;

  const apiKey = process.env.LIVEKIT_API_KEY;
  const apiSecret = process.env.LIVEKIT_API_SECRET;
  const url = process.env.LIVEKIT_URL;
  if (!apiKey || !apiSecret || !url) {
    return jsonError("unavailable", "LiveKit is not configured", 503);
  }

  const body = await parseJsonBody(request);
  if (body instanceof Response) return body;
  const b = body as { server_id?: string; channel_id?: string };
  if (!b.server_id || !b.channel_id) {
    return jsonError("validation_error", "server_id and channel_id are required", 400);
  }

  const { data: isMember } = await supabase.rpc("is_server_member", {
    p_server_id: b.server_id,
  });
  if (!isMember) return jsonError("forbidden", "Not a member of this server", 403);

  const { data: channel } = await supabase
    .from("channels")
    .select("id, server_id")
    .eq("id", b.channel_id)
    .eq("server_id", b.server_id)
    .maybeSingle();
  if (!channel) return jsonError("not_found", "Channel not found", 404);

  const token = signLiveKitToken(apiKey, apiSecret, user.id, b.channel_id);
  return jsonOk({ token, url, room: b.channel_id, identity: user.id });
}
